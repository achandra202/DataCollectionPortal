// src/app/api/auth/login/route.ts
import { NextResponse } from 'next/server';
import { getUserByEmailWithAuthDetails } from '@/lib/user-service'; // We'll create this
import bcrypt from 'bcryptjs';
import type { User } from '@/lib/types';

// Mock admin user for direct login during prototyping
const mockAdminUser: User = {
  id: 'admin-user-123',
  name: 'Admin User',
  email: 'admin@formforge.com',
  role: 'admin',
  avatarUrl: 'https://placehold.co/100x100.png',
  lab_name: 'Central Admin Lab',
  designation: 'Chief Administrator',
  mobile_no: '1234567890',
  registrationStatus: 'approved',
};
const MOCK_ADMIN_EMAIL = 'admin@formforge.com';
const MOCK_ADMIN_PASSWORD = 'admin123';


export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ message: 'Email and password are required.' }, { status: 400 });
    }

    // --- Special Mock Admin Login ---
    // This block is for demonstration purposes to allow easy admin login
    // without needing a seeded database admin.
    if (email.toLowerCase() === MOCK_ADMIN_EMAIL && password === MOCK_ADMIN_PASSWORD) {
        return NextResponse.json({ user: mockAdminUser, message: 'Login successful (mock admin)' });
    }
    // --- End Special Mock Admin Login ---


    const userWithAuth = await getUserByEmailWithAuthDetails(email);

    if (!userWithAuth) {
      return NextResponse.json({ message: 'Invalid email or password.' }, { status: 401 });
    }

    const isPasswordValid = await bcrypt.compare(password, userWithAuth.password_hash);

    if (!isPasswordValid) {
      return NextResponse.json({ message: 'Invalid email or password.' }, { status: 401 });
    }

    if (userWithAuth.registrationStatus !== 'approved') {
      let message = 'Your account is not yet approved.';
      if (userWithAuth.registrationStatus === 'pending') {
        message = 'Your account registration is still pending approval.';
      } else if (userWithAuth.registrationStatus === 'rejected') {
        message = 'Your account registration has been rejected. Please contact an administrator.';
      }
      return NextResponse.json({ message }, { status: 403 }); // Forbidden
    }

    // Prepare user data to send back, excluding password hash
    const userResponse: User = {
      id: userWithAuth.id,
      name: userWithAuth.name,
      email: userWithAuth.email,
      role: userWithAuth.role,
      avatarUrl: userWithAuth.avatarUrl, // Assuming avatarUrl is part of User type and fetched
      lab_name: userWithAuth.lab_name,
      designation: userWithAuth.designation,
      mobile_no: userWithAuh.mobile_no,
      registrationStatus: userWithAuth.registrationStatus,
      createdAt: userWithAuth.createdAt,
      updatedAt: userWithAuth.updatedAt,
    };

    return NextResponse.json({ user: userResponse, message: 'Login successful' });

  } catch (error) {
    console.error('Login API error:', error);
    return NextResponse.json({ message: (error as Error).message || 'An unexpected error occurred during login.' }, { status: 500 });
  }
}
