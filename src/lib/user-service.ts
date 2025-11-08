// src/lib/user-service.ts
import pool from '@/lib/db';
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import type { User, UserRegistrationData, RegistrationStatus } from '@/lib/types';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid'; // For generating user IDs if not auto-incremented strings

interface UserRow extends RowDataPacket {
  user_id: string;
  user_name: string | null;
  email: string;
  password_hash: string;
  role: 'admin' | 'user';
  lab_name: string | null;
  designation: string | null;
  mobile_no: string;
  registration_status: RegistrationStatus;
  created_at: string; // Kept as string, assuming DB returns formatted date strings
  updated_at: string; // Kept as string
}

// Extended User type for internal use, including password_hash
interface UserWithAuthDetails extends User {
  password_hash: string;
}


// Helper to map DB row to User object
function mapUserRowToUser(row: UserRow): User {
  return {
    id: row.user_id,
    name: row.user_name || undefined,
    email: row.email,
    role: row.role,
    lab_name: row.lab_name || undefined,
    designation: row.designation || undefined,
    mobile_no: row.mobile_no,
    registrationStatus: row.registration_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    // avatarUrl can be added if stored in DB or generated
  };
}

// Helper to map DB row to UserWithAuthDetails object (includes password_hash)
function mapUserRowToUserWithAuthDetails(row: UserRow): UserWithAuthDetails {
  return {
    id: row.user_id,
    name: row.user_name || undefined,
    email: row.email,
    password_hash: row.password_hash,
    role: row.role,
    lab_name: row.lab_name || undefined,
    designation: row.designation || undefined,
    mobile_no: row.mobile_no,
    registrationStatus: row.registration_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}


export async function registerUser(userData: UserRegistrationData): Promise<string> {
  const { userName, email, password, mobileNo, labName, designation } = userData;

  if (!userName || !email || !password || !mobileNo || !labName || !designation) {
    throw new Error('All fields (Name, Email, Password, Mobile No, Lab Name, Designation) are required for registration.');
  }

  const [existingUsers] = await pool.execute<UserRow[]>('SELECT user_id FROM users WHERE email = ? OR mobile_no = ?', [email, mobileNo]);
  if (existingUsers.length > 0) {
    throw new Error('Email or Mobile number already registered or pending approval.');
  }

  const userId = uuidv4(); 
  const hashedPassword = await bcrypt.hash(password, 10); 

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    
    const [result] = await connection.execute<ResultSetHeader>(
      'INSERT INTO users (user_id, user_name, email, password_hash, mobile_no, lab_name, designation, role, registration_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        userId,
        userName, 
        email,
        hashedPassword,
        mobileNo,
        labName,
        designation,
        'user', 
        'pending',
      ]
    );
    
    await connection.commit();
    return userId; 
  } catch (error) {
    await connection.rollback();
    console.error('Error registering user in DB:', error);
    if ((error as any).code === 'ER_DUP_ENTRY') {
        throw new Error('A user with this email or mobile number might already exist or is pending approval.');
    }
    throw new Error('Failed to register user due to a database error.');
  } finally {
    connection.release();
  }
}

export async function getPendingUsers(): Promise<User[]> {
  const [rows] = await pool.execute<UserRow[]>(
    "SELECT user_id, user_name, email, role, lab_name, designation, mobile_no, registration_status, DATE_FORMAT(created_at, '%Y-%m-%dT%TZ') AS created_at, DATE_FORMAT(updated_at, '%Y-%m-%dT%TZ') AS updated_at FROM users WHERE registration_status = 'pending' ORDER BY created_at ASC"
  );
  return rows.map(mapUserRowToUser);
}

export async function updateUserStatus(userId: string, status: RegistrationStatus): Promise<boolean> {
  if (!['approved', 'rejected'].includes(status)) {
    throw new Error('Invalid status provided. Must be "approved" or "rejected".');
  }

  const [result] = await pool.execute<ResultSetHeader>(
    'UPDATE users SET registration_status = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
    [status, userId]
  );
  return result.affectedRows > 0;
}

export async function getUserByEmail(email: string): Promise<User | null> {
    const [rows] = await pool.execute<UserRow[]>(
        "SELECT user_id, user_name, email, password_hash, role, lab_name, designation, mobile_no, registration_status, DATE_FORMAT(created_at, '%Y-%m-%dT%TZ') AS created_at, DATE_FORMAT(updated_at, '%Y-%m-%dT%TZ') AS updated_at FROM users WHERE email = ?",
        [email]
    );
    if (rows.length === 0) {
        return null;
    }
    return mapUserRowToUser(rows[0]);
}

export async function getUserByEmailWithAuthDetails(email: string): Promise<UserWithAuthDetails | null> {
    const [rows] = await pool.execute<UserRow[]>(
      "SELECT user_id, user_name, email, password_hash, role, lab_name, designation, mobile_no, registration_status, DATE_FORMAT(created_at, '%Y-%m-%dT%TZ') AS created_at, DATE_FORMAT(updated_at, '%Y-%m-%dT%TZ') AS updated_at FROM users WHERE email = ?",
      [email]
    );
    if (rows.length === 0) {
      return null;
    }
    return mapUserRowToUserWithAuthDetails(rows[0]);
}


export async function getUserById(userId: string): Promise<User | null> {
    const [rows] = await pool.execute<UserRow[]>(
        "SELECT user_id, user_name, email, password_hash, role, lab_name, designation, mobile_no, registration_status, DATE_FORMAT(created_at, '%Y-%m-%dT%TZ') AS created_at, DATE_FORMAT(updated_at, '%Y-%m-%dT%TZ') AS updated_at FROM users WHERE user_id = ?",
        [userId]
    );
    if (rows.length === 0) {
        return null;
    }
    return mapUserRowToUser(rows[0]);
}
