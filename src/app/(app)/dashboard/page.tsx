// src/app/(app)/dashboard/page.tsx
"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCurrentUser } from '@/hooks/use-current-user';
import { FilePlus2, ListChecks, BarChartBig, Edit, User, ShieldCheck, ArrowRight, Users, Archive, FolderArchive, Loader2, UserCheck, LogIn } from 'lucide-react';
import Image from 'next/image';
import type { Form } from '@/lib/types';
import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const { user, isLoading: userLoading } = useCurrentUser();
  const { toast } = useToast();
  const router = useRouter();
  const [forms, setForms] = useState<Form[]>([]);
  const [isLoadingForms, setIsLoadingForms] = useState(true);

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/auth/login');
    }
  }, [user, userLoading, router]);

  const fetchForms = useCallback(async () => {
    if (user && user.registrationStatus === 'approved') { 
      setIsLoadingForms(true);
      try {
        const response = await fetch('/api/forms'); 
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch forms');
        }
        const data: Form[] = await response.json();
        setForms(data.map(f => ({ ...f, id: Number(f.id) })));
      } catch (error) {
        console.error("Error fetching forms:", error);
        toast({
          title: "Error Loading Forms",
          description: (error as Error).message || "Could not load forms.",
          variant: "destructive",
        });
        setForms([]);
      } finally {
        setIsLoadingForms(false);
      }
    } else if (!userLoading && user && user.registrationStatus !== 'approved') {
      setForms([]); // Don't load forms if user not approved
      setIsLoadingForms(false);
      if (user.registrationStatus === 'pending') {
        toast({ title: "Account Pending", description: "Your registration is awaiting admin approval. Forms will be available once approved.", variant: "default", duration: 7000 });
      }
    }
  }, [user, userLoading, toast]);

  useEffect(() => {
    if (user) { // Only fetch if user object exists
      fetchForms();
    }
  }, [user, fetchForms]); // Depend on user object

  const handleArchiveForm = async (formId: number, formTitle: string) => {
    if (!confirm(`Are you sure you want to archive the form "${formTitle}"?`)) return;

    try {
      const response = await fetch(`/api/forms/${formId}/archive`, { method: 'POST' });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to archive form');
      }
      toast({ title: "Form Archived", description: `"${formTitle}" has been archived.` });
      fetchForms(); 
    } catch (error) {
      console.error("Error archiving form:", error);
      toast({ title: "Archive Failed", description: (error as Error).message, variant: "destructive" });
    }
  };


  if (userLoading || (!user && !userLoading) ) { // Show loading if user is loading OR if user is null and not yet redirected
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg font-semibold">Loading Dashboard...</p>
      </div>
    );
  }

  // If user is still null after loading, the redirect in useEffect should handle it.
  // This is a fallback or for scenarios where redirect hasn't happened yet.
  if (!user) {
     return (
      <div className="text-center py-10">
        <ShieldCheck className="mx-auto h-16 w-16 text-destructive mb-4" />
        <h1 className="font-headline text-2xl font-semibold mb-4">Access Denied</h1>
        <p className="mb-6 text-muted-foreground">Please log in to view the dashboard.</p>
        <Button asChild>
          <Link href="/auth/login"><LogIn className="mr-2 h-4 w-4" /> Go to Login</Link>
        </Button>
      </div>
    );
  }
  
  if (user.registrationStatus === 'pending') {
    return (
      <Card className="max-w-md mx-auto mt-10 shadow-lg">
        <CardHeader className="bg-primary/10">
          <CardTitle className="font-headline text-2xl text-primary flex items-center">
            <UserCheck className="mr-3 h-7 w-7 text-accent" /> Registration Pending Approval
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <p className="text-muted-foreground mb-4">
            Welcome, {user.name || 'User'}! Your registration has been submitted and is currently awaiting approval from an administrator.
          </p>
          <p className="text-muted-foreground">
            You will be able to access the full dashboard and its features once your account is approved.
          </p>
           <div className="mt-6 bg-amber-50 border border-amber-200 p-4 rounded-md text-sm text-amber-700">
            Please check back later or contact an administrator if you have any questions.
          </div>
        </CardContent>
      </Card>
    );
  }
  
  if (user.registrationStatus === 'rejected') {
    return (
      <Card className="max-w-md mx-auto mt-10 border-destructive shadow-lg">
        <CardHeader className="bg-destructive/10">
          <CardTitle className="font-headline text-2xl text-destructive flex items-center">
             <ShieldAlert className="mr-3 h-7 w-7 text-destructive" /> Registration Rejected
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <p className="text-muted-foreground mb-4">
            We regret to inform you, {user.name || 'User'}, that your registration request could not be approved at this time.
          </p>
          <p className="text-muted-foreground">
            If you believe this is an error, please contact the site administrator.
          </p>
           <Button asChild className="mt-6 w-full" variant="outline">
             <Link href="/">Return to Home</Link>
           </Button>
        </CardContent>
      </Card>
    );
  }

  // User is approved, proceed to normal dashboard content
  return (
    <div className="space-y-8">
      <Card className="bg-gradient-to-r from-primary to-accent text-primary-foreground shadow-xl">
        <CardHeader className="pb-2">
          <CardTitle className="font-headline text-3xl">Welcome back, {user.name || 'User'}!</CardTitle>
          <CardDescription className="text-primary-foreground/80 text-lg">
            You are logged in as {user.role === 'admin' ? 'an Administrator' : 'a Regular User'}.
          </CardDescription>
        </CardHeader>
        <CardContent>
           <p className="text-sm">Your central hub for managing and accessing data collection forms.</p>
        </CardContent>
      </Card>

      {user.role === 'admin' && (
        <section>
          <h2 className="font-headline text-2xl font-semibold mb-4 text-primary flex items-center">
            <ShieldCheck className="mr-3 h-7 w-7 text-accent" /> Admin Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="font-headline flex items-center"><FilePlus2 className="mr-2 text-accent" /> Create New Form</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">Design and publish new data collection forms.</p>
                <Button asChild className="w-full">
                  <Link href="/admin/forms/create">Create Form <ArrowRight className="ml-2 h-4 w-4"/></Link>
                </Button>
              </CardContent>
            </Card>
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="font-headline flex items-center"><UserCheck className="mr-2 text-accent" /> User Approvals</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">Manage pending user registrations.</p>
                <Button asChild className="w-full" variant="outline">
                  <Link href="/admin/users/pending">View Pending <ArrowRight className="ml-2 h-4 w-4"/></Link>
                </Button>
              </CardContent>
            </Card>
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="font-headline flex items-center"><FolderArchive className="mr-2 text-accent" /> Archived Forms</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">View and manage archived forms.</p>
                <Button asChild className="w-full" variant="outline">
                  <Link href="/admin/archived">View Archived <ArrowRight className="ml-2 h-4 w-4"/></Link>
                </Button>
              </CardContent>
            </Card>
            
          </div>
        </section>
      )}

      <section>
        <h2 className="font-headline text-2xl font-semibold mb-6 text-primary flex items-center">
          <ListChecks className="mr-3 h-7 w-7 text-accent" /> Active Forms
        </h2>
        {isLoadingForms && !forms.length ? (
           <div className="flex items-center justify-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="ml-3 text-muted-foreground">Loading forms...</p>
          </div>
        ) : forms.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <Image src="https://placehold.co/300x200.png" data-ai-hint="empty state document" alt="No forms" width={300} height={200} className="mx-auto mb-4 rounded-md" />
              <p className="text-muted-foreground">No active forms available at the moment.</p>
              {user.role === 'admin' && (
                <Button asChild className="mt-4">
                  <Link href="/admin/forms/create">Create Your First Form</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {forms.map((form) => (
              <Card key={form.id} className="flex flex-col justify-between hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle className="font-headline text-xl">{form.title}</CardTitle>
                  <CardDescription>{form.description || 'No description available.'}</CardDescription>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="text-sm text-muted-foreground">Created: {new Date(form.createdAt).toLocaleDateString()}</p>
                </CardContent>
                <CardContent className="border-t pt-4">
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="default" className="flex-1 min-w-[120px]">
                      <Link href={`/forms/${form.id}`}>
                        <User className="mr-2 h-4 w-4" /> Fill Form
                      </Link>
                    </Button>
                    {user.role === 'admin' && (
                      <>
                        <Button asChild variant="outline" className="flex-1 min-w-[100px]">
                          <Link href={`/admin/forms/${form.id}/edit`}>
                            <Edit className="mr-2 h-4 w-4" /> Edit
                          </Link>
                        </Button>
                        <Button asChild variant="outline" className="flex-1 min-w-[120px]">
                          <Link href={`/admin/forms/${form.id}/results`}>
                            <BarChartBig className="mr-2 h-4 w-4" /> Results
                          </Link>
                        </Button>
                         <Button 
                            variant="outline" 
                            className="flex-1 min-w-[120px] text-amber-700 border-amber-500 hover:bg-amber-50 hover:text-amber-800"
                            onClick={() => handleArchiveForm(form.id, form.title)}
                          >
                            <Archive className="mr-2 h-4 w-4" /> Archive
                          </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
