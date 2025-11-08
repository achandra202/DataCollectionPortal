// src/app/auth/register/page.tsx
"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import Link from 'next/link';
import { Loader2, UserPlus, ArrowLeft, ShieldCheck, MessageSquare } from 'lucide-react';
import type { UserRegistrationData } from '@/lib/types';

type RegistrationStep = 'details' | 'otp';

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState<RegistrationStep>('details');
  const [formData, setFormData] = useState<UserRegistrationData>({
    userName: '',
    email: '',
    password: '',
    mobileNo: '',
    labName: '',
    designation: '',
  });
  const [otpData, setOtpData] = useState({ emailOtp: '', mobileOtp: '' });
  const [mockOtps, setMockOtps] = useState<{ email?: string, mobile?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (step === 'details') {
      setFormData(prev => ({ ...prev, [name]: value }));
    } else {
      setOtpData(prev => ({ ...prev, [name]: value }));
    }
  };

  const validateDetails = () => {
    const { userName, email, password, mobileNo, labName, designation } = formData;
    if (!userName || !email || !password || !mobileNo || !labName || !designation) {
      toast({ title: "Missing Information", description: "All fields are required.", variant: "destructive" });
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      toast({ title: "Invalid Email", description: "Please enter a valid email address.", variant: "destructive" });
      return false;
    }
    if (!/^\d{10,15}$/.test(mobileNo)) {
      toast({ title: "Invalid Mobile Number", description: "Please enter a valid 10-15 digit mobile number.", variant: "destructive" });
      return false;
    }
    if (password.length < 6) {
      toast({ title: "Password Too Short", description: "Password must be at least 6 characters long.", variant: "destructive" });
      return false;
    }
    return true;
  };

  const handleRequestOtp = async () => {
    if (!validateDetails()) return;
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to request OTPs');
      }

      setMockOtps({ email: result.mockEmailOtp, mobile: result.mockMobileOtp });
      setStep('otp');
      toast({
        title: "OTPs Generated (Simulated)",
        description: `For testing: Email OTP is ${result.mockEmailOtp}, Mobile OTP is ${result.mockMobileOtp}. Please enter them below.`,
        variant: "default",
        duration: 10000, 
      });
    } catch (error) {
      toast({ title: "OTP Request Error", description: (error as Error).message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteRegistration = async () => {
    if (!otpData.emailOtp || !otpData.mobileOtp) {
      toast({ title: "Missing OTPs", description: "Please enter both Email and Mobile OTPs.", variant: "destructive" });
      return;
    }
    setIsLoading(true);

    try {
      const payload = {
        originalData: formData,
        emailOtp: otpData.emailOtp,
        mobileOtp: otpData.mobileOtp,
        mockEmailOtpProvided: mockOtps.email, 
        mockMobileOtpProvided: mockOtps.mobile,
      };

      const response = await fetch('/api/auth/complete-registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Registration failed');
      }

      toast({
        title: "Registration Submitted",
        description: "Your registration is pending admin approval. You will be notified once approved.",
        variant: "default",
        duration: 7000,
      });
      router.push('/'); // Redirect to login or home after successful submission
    } catch (error) {
      toast({ title: "Registration Error", description: (error as Error).message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step === 'details') {
      handleRequestOtp();
    } else {
      handleCompleteRegistration();
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background to-secondary/30 py-12 px-4">
      <div className="absolute top-4 left-4">
        <Button variant="outline" asChild>
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
          </Link>
        </Button>
      </div>
      <Card className="w-full max-w-lg shadow-xl">
        <CardHeader className="text-center">
          {step === 'details' ? <UserPlus className="mx-auto h-12 w-12 text-primary mb-4" /> : <ShieldCheck className="mx-auto h-12 w-12 text-primary mb-4" />}
          <CardTitle className="font-headline text-3xl">
            {step === 'details' ? 'Create Account' : 'Verify OTPs'}
          </CardTitle>
          <CardDescription>
            {step === 'details' ? 'Fill in the details below to register for the portal.' : 'Enter the OTPs sent to your email and mobile (simulated).'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {step === 'details' && (
              <>
                <div>
                  <Label htmlFor="userName">Full Name <span className="text-destructive">*</span></Label>
                  <Input id="userName" name="userName" type="text" value={formData.userName} onChange={handleChange} placeholder="John Doe" required />
                </div>
                <div>
                  <Label htmlFor="email">Email Address <span className="text-destructive">*</span></Label>
                  <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" required />
                </div>
                <div>
                  <Label htmlFor="password">Password <span className="text-destructive">*</span></Label>
                  <Input id="password" name="password" type="password" value={formData.password || ''} onChange={handleChange} placeholder="•••••••• (min. 6 characters)" required />
                </div>
                <div>
                  <Label htmlFor="mobileNo">Mobile Number <span className="text-destructive">*</span></Label>
                  <Input id="mobileNo" name="mobileNo" type="tel" value={formData.mobileNo} onChange={handleChange} placeholder="e.g. 9876543210" required />
                </div>
                <div>
                  <Label htmlFor="labName">Lab Name <span className="text-destructive">*</span></Label>
                  <Input id="labName" name="labName" type="text" value={formData.labName} onChange={handleChange} placeholder="e.g. Central Research Lab" required />
                </div>
                <div>
                  <Label htmlFor="designation">Designation <span className="text-destructive">*</span></Label>
                  <Input id="designation" name="designation" type="text" value={formData.designation} onChange={handleChange} placeholder="e.g. Senior Scientist" required />
                </div>
              </>
            )}

            {step === 'otp' && (
              <>
                {mockOtps.email && mockOtps.mobile && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-700">
                        <p><strong>Simulation Only:</strong></p>
                        <p>Email OTP: <span className="font-bold">{mockOtps.email}</span></p>
                        <p>Mobile OTP: <span className="font-bold">{mockOtps.mobile}</span></p>
                    </div>
                )}
                <div>
                  <Label htmlFor="emailOtp">Email OTP <span className="text-destructive">*</span></Label>
                  <Input id="emailOtp" name="emailOtp" type="text" value={otpData.emailOtp} onChange={handleChange} placeholder="Enter Email OTP" required />
                </div>
                <div>
                  <Label htmlFor="mobileOtp">Mobile OTP <span className="text-destructive">*</span></Label>
                  <Input id="mobileOtp" name="mobileOtp" type="text" value={otpData.mobileOtp} onChange={handleChange} placeholder="Enter Mobile OTP" required />
                </div>
                 <Button type="button" variant="link" onClick={() => { setStep('details'); setMockOtps({}); }} className="text-sm">
                    Back to Details
                </Button>
              </>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 
               (step === 'details' ? <MessageSquare className="mr-2 h-4 w-4" /> : <ShieldCheck className="mr-2 h-4 w-4" />)}
              {isLoading ? 'Processing...' : (step === 'details' ? 'Get OTPs' : 'Verify & Complete Registration')}
            </Button>
          </form>
          {step === 'details' && (
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/auth/login" className="font-medium text-primary hover:underline">
                Login here
              </Link>
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
