// src/controllers/userController.js
import pool from '../config/db.js';
import cloudinary from '../config/cloudinary.js';
import streamifier from 'streamifier';

export const getUsers = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, username, email, role, avatar_url, updated_at FROM users');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch users', error: err.message });
  }
};

export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query('SELECT id, username, email, role, avatar_url, updated_at FROM users WHERE id = $1', [id]);
    if (!rows.length) return res.status(404).json({ message: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching user', error: err.message });
  }
};

// Update profile - hanya boleh user sendiri
export const updateProfile = async (req, res) => {
  try {
    const { id } = req.params;
    if (parseInt(id) !== req.user.id) return res.status(403).json({ message: 'Forbidden: cannot edit other user profile' });

    const { username, email, password } = req.body;
    // basic validation
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Invalid email' });
    if (password && password.length < 6) return res.status(400).json({ message: 'Password min 6 chars' });

    // build dynamic update
    const fields = [];
    const values = [];
    let idx = 1;
    if (username) { fields.push(`username = $${idx++}`); values.push(username); }
    if (email) { fields.push(`email = $${idx++}`); values.push(email); }
    if (password) {
      const bcrypt = await import('bcryptjs');
      const hashed = await bcrypt.hash(password, 10);
      fields.push(`password = $${idx++}`); values.push(hashed);
    }
    // always update updated_at
    fields.push(`updated_at = now()`);

    if (!fields.length) return res.status(400).json({ message: 'No data to update' });
    const query = `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx} RETURNING id, username, email, role, avatar_url, updated_at`;
    values.push(id);

    const { rows } = await pool.query(query, values);
    res.json({ message: 'Profile updated', user: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Username or email already exists' });
    res.status(500).json({ message: 'Update failed', error: err.message });
  }
};

// Upload avatar to Cloudinary
export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const uploadStream = () =>
      new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: 'avatars' }, (error, result) => {
          if (error) reject(error);
          else resolve(result);
        });
        streamifier.createReadStream(req.file.buffer).pipe(stream);
      });

    const result = await uploadStream();
    const id = req.user.id;

    await pool.query('UPDATE users SET avatar_url = $1, updated_at = now() WHERE id = $2', [result.secure_url, id]);

    res.json({ message: 'Avatar uploaded', url: result.secure_url });
  } catch (err) {
    res.status(500).json({ message: 'Upload failed', error: err.message });
  }
};

// Optional delete user (user can delete own account)
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (parseInt(id) !== req.user.id) return res.status(403).json({ message: 'Forbidden' });

    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Delete failed', error: err.message });
  }
};
