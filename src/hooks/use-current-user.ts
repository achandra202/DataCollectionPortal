// src/hooks/use-current-user.ts
"use client";

import type { User, UserRole, RegistrationStatus } from '@/lib/types';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation'; // Import useRouter

// Mock user data - in a real app, this would come from an auth provider/API
const mockAdminUser: User = {
  id: 'admin-user-123',
  name: 'Admin User',
  email: 'admin@formforge.com',
  role: 'admin',
  avatarUrl: 'https://placehold.co/100x100.png',
  lab_name: 'Central Admin Lab',
  designation: 'Chief Administrator',
  mobile_no: '1234567890', // Ensure this matches DB constraints if testing against it
  registrationStatus: 'approved',
};

const mockRegularUser: User = {
  id: 'regular-user-456',
  name: 'Regular User',
  email: 'user@formforge.com',
  role: 'user',
  avatarUrl: 'https://placehold.co/100x100.png',
  lab_name: 'Research Lab Alpha',
  designation: 'Senior Scientist',
  mobile_no: '0987654321', // Ensure this matches DB constraints
  registrationStatus: 'approved',
};

const mockPendingUser: User = {
  id: 'pending-user-789',
  name: 'Pending User',
  email: 'pending@formforge.com',
  role: 'user', // Default role
  mobile_no: '5555555555', // Ensure this matches DB constraints
  registrationStatus: 'pending',
  lab_name: 'Applied Sciences',
  designation: 'Intern',
};

// This variable will now store the current user object, or null if logged out.
// It acts as our client-side "session" for the prototype.
let currentUserObject: User | null = null;


export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(currentUserObject); // Initialize with current state
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter(); // For navigation

  useEffect(() => {
    // On initial load, set the user from our "session" variable.
    // No automatic API call here; login will explicitly set the user.
    setUser(currentUserObject);
    setIsLoading(false);
  }, []);


  const login = useCallback((userData: User) => {
    setIsLoading(true);
    currentUserObject = userData; // Update our "session"
    setUser(userData);
    setIsLoading(false);
    // router.push('/dashboard'); // Can be handled by the login page itself
  }, [router]);


  const logout = useCallback(() => {
    setIsLoading(true);
    currentUserObject = null; // Clear our "session"
    setUser(null);
    setIsLoading(false);
    router.push('/auth/login'); // Redirect to login page after logout
  }, [router]);


  // Role switching for testing purposes, only works if already "logged in"
  const switchToAdmin = () => {
    setIsLoading(true);
    currentUserObject = mockAdminUser;
    setUser(mockAdminUser);
    setTimeout(() => setIsLoading(false), 100); 
  };

  const switchToUser = () => {
    setIsLoading(true);
    currentUserObject = mockRegularUser;
    setUser(mockRegularUser);
    setTimeout(() => setIsLoading(false), 100); 
  };
  
  // Function to simulate logging in as a specific mock user for testing other states
  const loginAs = (role: 'admin' | 'user' | 'pending') => {
    setIsLoading(true);
    if (role === 'admin') {
      currentUserObject = mockAdminUser;
    } else if (role === 'user') {
      currentUserObject = mockRegularUser;
    } else if (role === 'pending') {
      currentUserObject = mockPendingUser; 
    }
    setUser(currentUserObject);
    setTimeout(() => setIsLoading(false), 100);
  };


  return { user, isLoading, login, logout, switchToAdmin, switchToUser, loginAs };
}
