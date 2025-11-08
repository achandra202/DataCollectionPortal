// src/app/api/auth/complete-registration/route.ts
import { NextResponse } from 'next/server';
import { registerUser } from '@/lib/user-service';
import type { RegistrationWithOtpData, UserRegistrationData } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const body = await request.json() as RegistrationWithOtpData & { originalData: UserRegistrationData, mockEmailOtpProvided: string, mockMobileOtpProvided: string };
    
    const { originalData, emailOtp, mobileOtp, mockEmailOtpProvided, mockMobileOtpProvided } = body;

    if (!originalData || !emailOtp || !mobileOtp || !mockEmailOtpProvided || !mockMobileOtpProvided) {
      return NextResponse.json({ message: 'Missing required data for completing registration.' }, { status: 400 });
    }
    
    const { userName, email, password, mobileNo, labName, designation } = originalData;
    if (!userName || !email || !password || !mobileNo || !labName || !designation) {
         return NextResponse.json({ message: 'Original registration data is incomplete.' }, { status: 400 });
    }


    // Simulate OTP verification
    // In a real app, you would compare against OTPs stored temporarily (e.g., in cache or DB)
    // For this prototype, we expect the client to send back the mock OTPs it received for verification.
    if (emailOtp !== mockEmailOtpProvided || mobileOtp !== mockMobileOtpProvided) {
      return NextResponse.json({ message: 'Invalid OTPs provided.' }, { status: 400 });
    }

    // If OTPs are "valid", proceed to register the user
    const userId = await registerUser({
        userName,
        email,
        password, // Password should be from originalData
        mobileNo,
        labName,
        designation,
    });
    
    return NextResponse.json({ userId, message: 'Registration successful, pending admin approval.' }, { status: 201 });

  } catch (error) {
    console.error('Complete Registration API error:', error);
    const errorMessage = (error as Error).message || 'An unexpected error occurred during registration.';
    if (errorMessage.toLowerCase().includes('email already registered') || errorMessage.toLowerCase().includes('might already exist')) {
        return NextResponse.json({ message: errorMessage }, { status: 409 });
    }
    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }
}
