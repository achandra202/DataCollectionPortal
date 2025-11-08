// src/app/admin/users/pending/page.tsx
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser } from '@/hooks/use-current-user';
import type { User, RegistrationStatus } from '@/lib/types';
import { Loader2, ArrowLeft, CheckCircle2, XCircle, Mail, Phone, Building, Briefcase } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';

export default function PendingUsersPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user: adminUser, isLoading: adminLoading } = useCurrentUser();
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const fetchPendingUsers = useCallback(async () => {
    if (adminUser && adminUser.role === 'admin') {
      setIsLoadingUsers(true);
      try {
        const response = await fetch('/api/admin/users/pending');
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch pending users');
        }
        const data: User[] = await response.json();
        setPendingUsers(data);
      } catch (error) {
        console.error("Error fetching pending users:", error);
        toast({
          title: "Error",
          description: (error as Error).message || "Could not load pending users.",
          variant: "destructive",
        });
      } finally {
        setIsLoadingUsers(false);
      }
    }
  }, [adminUser, toast]);

  useEffect(() => {
    if (!adminLoading && (!adminUser || adminUser.role !== 'admin')) {
      toast({ title: "Access Denied", description: "You must be an admin to view this page.", variant: "destructive" });
      router.push('/dashboard');
    } else if (adminUser) {
      fetchPendingUsers();
    }
  }, [adminUser, adminLoading, router, toast, fetchPendingUsers]);

  const handleUpdateStatus = async (userId: string, newStatus: RegistrationStatus) => {
    if (!confirm(`Are you sure you want to ${newStatus} this user registration?`)) return;
    
    setUpdatingUserId(userId);
    try {
      const response = await fetch(`/api/admin/users/${userId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Failed to ${newStatus} user`);
      }
      toast({
        title: `User ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`,
        description: `The user registration has been successfully ${newStatus}.`,
      });
      fetchPendingUsers(); // Refresh the list
    } catch (error) {
      console.error(`Error updating user ${userId} status:`, error);
      toast({
        title: "Update Failed",
        description: (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setUpdatingUserId(null);
    }
  };

  if (adminLoading || (isLoadingUsers && adminUser && adminUser.role === 'admin')) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg font-semibold">Loading Pending Approvals...</p>
      </div>
    );
  }
  
  if (!adminUser || adminUser.role !== 'admin') {
    // Should be redirected by useEffect, this is a fallback.
    return <div className="text-center py-10"><p>Access Denied.</p></div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-semibold text-primary flex items-center">
          <UserCheck className="mr-3 h-8 w-8" /> Pending User Approvals
        </h1>
        <Button variant="outline" onClick={() => router.push('/dashboard')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
        </Button>
      </div>

      {pendingUsers.length === 0 && !isLoadingUsers ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <Image src="https://placehold.co/300x200.png" data-ai-hint="empty inbox checklist" alt="No pending approvals" width={300} height={200} className="mx-auto mb-4 rounded-md" />
            <p className="text-muted-foreground">There are no pending user registrations at the moment.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>User Registrations Awaiting Approval</CardTitle>
            <CardDescription>Review the details and approve or reject registrations.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead>Lab / Designation</TableHead>
                  <TableHead>Registered On</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name || 'N/A'}</TableCell>
                    <TableCell>
                        <div className="flex items-center">
                            <Mail className="mr-2 h-4 w-4 text-muted-foreground" />
                            {user.email}
                        </div>
                    </TableCell>
                    <TableCell>
                        <div className="flex items-center">
                            <Phone className="mr-2 h-4 w-4 text-muted-foreground" />
                            {user.mobile_no}
                        </div>
                    </TableCell>
                    <TableCell>
                        {user.lab_name && <div className="flex items-center text-sm"><Building className="mr-1.5 h-3.5 w-3.5 text-muted-foreground"/> {user.lab_name}</div>}
                        {user.designation && <div className="flex items-center text-xs text-muted-foreground mt-0.5"><Briefcase className="mr-1.5 h-3 w-3"/> {user.designation}</div>}
                        {!user.lab_name && !user.designation && 'N/A'}
                    </TableCell>
                    <TableCell>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-green-600 border-green-500 hover:bg-green-50 hover:text-green-700"
                        onClick={() => handleUpdateStatus(user.id, 'approved')}
                        disabled={updatingUserId === user.id}
                      >
                        {updatingUserId === user.id && newStatus === 'approved' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        <span className="ml-1.5">Approve</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-600 border-red-500 hover:bg-red-50 hover:text-red-700"
                        onClick={() => handleUpdateStatus(user.id, 'rejected')}
                        disabled={updatingUserId === user.id}
                      >
                         {updatingUserId === user.id && newStatus === 'rejected' ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                         <span className="ml-1.5">Reject</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
           {pendingUsers.length > 0 && <CardFooter className="text-sm text-muted-foreground">
            Displaying {pendingUsers.length} pending registration(s).
          </CardFooter>}
        </Card>
      )}
    </div>
  );
}
// Helper variable to satisfy TypeScript inside button onClick, as newStatus isn't directly available there
let newStatus: RegistrationStatus; 
