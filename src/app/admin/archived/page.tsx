// src/app/admin/archived/page.tsx
"use client";

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCurrentUser } from '@/hooks/use-current-user';
import { ArchiveRestore, ArrowLeft, Loader2, Eye, FolderOpen } from 'lucide-react';
import type { Form } from '@/lib/types';
import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function ArchivedFormsPage() {
  const { user, isLoading: userLoading } = useCurrentUser();
  const { toast } = useToast();
  const router = useRouter();
  const [archivedForms, setArchivedForms] = useState<Form[]>([]);
  const [isLoadingForms, setIsLoadingForms] = useState(true);

  const fetchArchivedForms = useCallback(async () => {
    if (user && user.role === 'admin') {
      setIsLoadingForms(true);
      try {
        const response = await fetch('/api/forms/archived');
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch archived forms');
        }
        const data: Form[] = await response.json();
        setArchivedForms(data.map(f => ({ ...f, id: Number(f.id) })));
      } catch (error) {
        console.error("Error fetching archived forms:", error);
        toast({
          title: "Error",
          description: (error as Error).message || "Could not load archived forms.",
          variant: "destructive",
        });
        setArchivedForms([]);
      } finally {
        setIsLoadingForms(false);
      }
    } else if (!userLoading && (!user || user.role !== 'admin')) {
      toast({ title: "Access Denied", description: "You must be an admin to view this page.", variant: "destructive" });
      router.push('/dashboard');
    }
  }, [user, userLoading, toast, router]);

  useEffect(() => {
    fetchArchivedForms();
  }, [fetchArchivedForms]);

  const handleUnarchiveForm = async (formId: number, formTitle: string) => {
    if (!confirm(`Are you sure you want to unarchive the form "${formTitle}"?`)) return;

    try {
      const response = await fetch(`/api/forms/${formId}/archive`, { method: 'DELETE' });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to unarchive form');
      }
      toast({ title: "Form Unarchived", description: `"${formTitle}" has been restored.` });
      fetchArchivedForms(); // Refresh the list
    } catch (error) {
      console.error("Error unarchiving form:", error);
      toast({ title: "Unarchive Failed", description: (error as Error).message, variant: "destructive" });
    }
  };

  if (userLoading || (isLoadingForms && user && user.role === 'admin')) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg font-semibold">Loading Archived Forms...</p>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
     // Should be redirected by useEffect, this is a fallback.
    return (
      <div className="text-center py-10">
        <h1 className="font-headline text-2xl font-semibold mb-4">Access Denied</h1>
        <p className="mb-6">You do not have permission to view this page.</p>
        <Button asChild>
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-semibold text-primary flex items-center">
            <FolderOpen className="mr-3 h-8 w-8" /> Archived Forms
        </h1>
        <Button variant="outline" onClick={() => router.push('/dashboard')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
        </Button>
      </div>
      
      {archivedForms.length === 0 && !isLoadingForms ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <Image src="https://placehold.co/300x200.png" data-ai-hint="empty archive box" alt="No archived forms" width={300} height={200} className="mx-auto mb-4 rounded-md" />
            <p className="text-muted-foreground">There are no archived forms at the moment.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {archivedForms.map((form) => (
            <Card key={form.id} className="flex flex-col justify-between hover:shadow-lg transition-shadow bg-muted/30">
              <CardHeader>
                <CardTitle className="font-headline text-xl">{form.title}</CardTitle>
                <CardDescription>{form.description || 'No description available.'}</CardDescription>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-sm text-muted-foreground">Archived on: {new Date(form.updatedAt).toLocaleDateString()}</p>
                <p className="text-sm text-muted-foreground">Originally created: {new Date(form.createdAt).toLocaleDateString()}</p>
              </CardContent>
              <CardContent className="border-t pt-4">
                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    className="flex-1 text-green-700 border-green-500 hover:bg-green-50 hover:text-green-800"
                    onClick={() => handleUnarchiveForm(form.id, form.title)}
                  >
                    <ArchiveRestore className="mr-2 h-4 w-4" /> Unarchive
                  </Button>
                  <Button asChild variant="secondary" className="flex-1">
                    <Link href={`/admin/forms/${form.id}/results`}>
                      <Eye className="mr-2 h-4 w-4" /> View Submissions
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
