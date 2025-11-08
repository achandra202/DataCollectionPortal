// src/app/api/auth/register/route.ts -> Renamed to src/app/api/auth/request-otp/route.ts
// This file will handle the first step of registration: data validation and mock OTP generation.

import { NextResponse } from 'next/server';
import type { UserRegistrationData } from '@/lib/types';
import { getUserByEmail } from '@/lib/user-service'; // To check if email is already in use or pending

export async function POST(request: Request) {
  try {
    const body = await request.json() as UserRegistrationData;
    const { userName, email, password, mobileNo, labName, designation } = body;

    // Validate mandatory fields
    if (!userName || !email || !password || !mobileNo || !labName || !designation) {
      return NextResponse.json({ message: 'All fields (Name, Email, Password, Mobile No, Lab Name, Designation) are required.' }, { status: 400 });
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
        return NextResponse.json({ message: 'Invalid email format.' }, { status: 400 });
    }
    // Basic mobile validation (e.g., 10-15 digits) - adjust as per specific country codes if needed
    if (!/^\d{10,15}$/.test(mobileNo)) {
        return NextResponse.json({ message: 'Invalid mobile number format. Must be 10-15 digits.' }, { status: 400 });
    }
    if (password.length < 6) {
        return NextResponse.json({ message: 'Password must be at least 6 characters long.' }, { status: 400 });
    }

    // Check if user already exists or is pending
    const existingUser = await getUserByEmail(email);
    if (existingUser) {
        if (existingUser.registrationStatus === 'pending') {
            return NextResponse.json({ message: 'This email is already registered and pending approval.' }, { status: 409 });
        }
        return NextResponse.json({ message: 'This email is already registered.' }, { status: 409 });
    }

    // Simulate OTP generation
    const mockEmailOtp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
    const mockMobileOtp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP

    // In a real app, you'd send these OTPs via email/SMS and store them temporarily (e.g., in cache or a temp table with expiry)
    // For this prototype, we return them directly to the client for simulation.
    
    return NextResponse.json({ 
      success: true, 
      message: 'OTP generation successful (simulated). Please use the OTPs shown to complete registration.',
      mockEmailOtp, // For simulation
      mockMobileOtp,  // For simulation
      // Pass back validated user data so client doesn't need to store password in state for too long, or re-validate again
      // However, sending password back and forth is not ideal.
      // A better approach for real app: generate a short-lived token associated with this request.
      // For prototype simplicity, we'll expect client to hold validated form data (excluding password for OTP step if possible, or handle securely)
    }, { status: 200 });

  } catch (error) {
    console.error('Request OTP API error:', error);
    return NextResponse.json({ message: (error as Error).message || 'An unexpected error occurred.' }, { status: 500 });
  }
}
