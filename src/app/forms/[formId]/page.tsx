// src/app/forms/[formId]/page.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Form, FormField as FormFieldType } from "@/lib/types";
import { ArrowLeft, Send, Loader2, Share2, ShieldAlert, LockKeyhole } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser } from '@/hooks/use-current-user';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";


export default function FillFormPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { user: currentUser } = useCurrentUser(); 
  const formIdParam = params.formId as string;

  const [form, setForm] = useState<Form | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [shareableLink, setShareableLink] = useState('');

  // States for eSign OTP simulation
  const [showESignOtpModal, setShowESignOtpModal] = useState(false);
  const [enteredESignOtp, setEnteredESignOtp] = useState('');
  const [mockESignOtp, setMockESignOtp] = useState('');

  const generateMockESignOtp = useCallback(() => {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    setMockESignOtp(otp);
    return otp;
  }, []);

  useEffect(() => {
    const formIdNum = parseInt(formIdParam, 10);
    if (formIdParam && !isNaN(formIdNum)) {
      setIsLoading(true);
      fetch(`/api/forms/${formIdNum}`)
        .then(res => {
          if (!res.ok) {
             if (res.status === 404) throw new Error('Form not found.');
            throw new Error(`Error fetching form: ${res.statusText}`);
          }
          return res.json();
        })
        .then((data: Form) => {
          setForm({...data, id: Number(data.id)});
          if (data.isArchived) {
             toast({ title: "Form Archived", description: "This form is archived and may not accept new submissions.", variant: "default" });
          }
          const initialData: Record<string, any> = {};
          data.fields.forEach(field => {
            initialData[field.id] = field.type === 'checkbox' ? false : '';
          });
          setFormData(initialData);
          if (typeof window !== 'undefined') {
            setShareableLink(`${window.location.origin}/forms/${data.id}`);
          }
        })
        .catch(error => {
          console.error("Error fetching form:", error);
          toast({ title: "Form Load Error", description: (error as Error).message || "The requested form could not be loaded.", variant: "destructive" });
          router.push('/dashboard');
        })
        .finally(() => setIsLoading(false));
    } else if (formIdParam) {
        toast({ title: "Invalid Form ID", description: "The form ID in the URL is not valid.", variant: "destructive" });
        router.push('/dashboard');
        setIsLoading(false);
    }
  }, [formIdParam, router, toast]);

  const handleInputChange = (fieldId: string, value: any) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }));
  };

  const validateForm = () => {
    if (!form) return false;
    for (const field of form.fields || []) {
      const value = formData[field.id];
      if (field.required) {
        if (field.type === 'checkbox' && value !== true) {
          toast({ title: "Validation Error", description: `Field "${field.label}" is required.`, variant: "destructive" });
          return false;
        }
        if (field.type !== 'checkbox' && (value === undefined || value === null || String(value).trim() === '')) {
          toast({ title: "Validation Error", description: `Field "${field.label}" is required.`, variant: "destructive" });
          return false;
        }
      }
    }
    return true;
  }

  const handleProceedToESign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || form.isArchived) {
      toast({ title: "Submission Blocked", description: "This form is archived or unavailable.", variant: "destructive" });
      return;
    }
    if (!validateForm()) return;

    const otp = generateMockESignOtp();
    setEnteredESignOtp(''); // Clear previous OTP
    setShowESignOtpModal(true);
    toast({
        title: "eSign OTP (Simulation)",
        description: `For testing, enter OTP: ${otp}`,
        duration: 10000,
    });
  };
  
  const handleFinalSubmitWithOtp = async () => {
    if (enteredESignOtp !== mockESignOtp) {
      toast({ title: "Invalid OTP", description: "The eSign OTP entered is incorrect.", variant: "destructive" });
      return;
    }
    
    if (!form || !form.id) return;
    const formIdNum = form.id;

    setIsSubmitting(true);
    setShowESignOtpModal(false);

    const submissionPayload = {
      data: formData,
      submittedByUserId: currentUser?.id,
      // In a real scenario, you might include the eSign transaction ID or OTP details here
      // eSignedWithOtp: enteredESignOtp 
    };

    try {
      const response = await fetch(`/api/forms/${formIdNum}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submissionPayload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Server error: ${response.status}`);
      }

      await response.json(); 
      toast({ title: "Form Submitted & eSigned", description: `Your response for "${form?.title}" has been recorded.`, variant: "default" });
      
      const initialData: Record<string, any> = {};
      form?.fields.forEach(field => {
        initialData[field.id] = field.type === 'checkbox' ? false : '';
      });
      setFormData(initialData);

    } catch (error) {
        console.error("Failed to submit form:", error);
        toast({ title: "Submission Failed", description: (error as Error).message || "Could not submit the form.", variant: "destructive" });
    } finally {
        setIsSubmitting(false);
    }
  };


  const copyShareLink = () => {
    if (!shareableLink) {
        toast({ title: "Error", description: "Shareable link is not available yet.", variant: "destructive"});
        return;
    }
    navigator.clipboard.writeText(shareableLink)
      .then(() => {
        toast({ title: "Link Copied!", description: "Form link copied to clipboard.", variant: "default" });
      })
      .catch(err => {
        toast({ title: "Copy Failed", description: "Could not copy link. Please try manually.", variant: "destructive" });
        console.error('Failed to copy: ', err);
      });
  };


  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg font-semibold">Loading Form...</p>
      </div>
    );
  }

  if (!form) {
    return ( 
      <div className="text-center py-10">
        <h1 className="font-headline text-2xl font-semibold text-destructive">Form Not Found</h1>
        <p className="mb-4 text-muted-foreground">The form you are looking for might have been moved or does not exist.</p>
        <Button onClick={() => router.push('/dashboard')} variant="outline" className="mt-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Go to Dashboard
        </Button>
      </div>
    );
  }

  const renderField = (field: FormFieldType) => {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'number':
      case 'date':
        return <Input type={field.type} id={field.id} value={formData[field.id] || ''} onChange={(e) => handleInputChange(field.id, e.target.value)} required={field.required} placeholder={field.placeholder} disabled={form.isArchived} />;
      case 'textarea':
        return <Textarea id={field.id} value={formData[field.id] || ''} onChange={(e) => handleInputChange(field.id, e.target.value)} required={field.required} placeholder={field.placeholder} disabled={form.isArchived} />;
      case 'dropdown':
        return (
          <Select value={formData[field.id] || ''} onValueChange={(value) => handleInputChange(field.id, value)} required={field.required} disabled={form.isArchived}>
            <SelectTrigger id={field.id}><SelectValue placeholder={field.placeholder || "Select an option"} /></SelectTrigger>
            <SelectContent>
              {field.options?.map(option => (
                <SelectItem key={option.id} value={option.value}>{option.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case 'radio':
        return (
          <RadioGroup id={field.id} value={formData[field.id] || ''} onValueChange={(value) => handleInputChange(field.id, value)} required={field.required} disabled={form.isArchived}>
            <div className="space-y-2">
              {field.options?.map(option => (
                <div key={option.id} className="flex items-center space-x-2">
                  <RadioGroupItem value={option.value} id={`${field.id}-${option.id}`} disabled={form.isArchived} />
                  <Label htmlFor={`${field.id}-${option.id}`}>{option.label}</Label>
                </div>
              ))}
            </div>
          </RadioGroup>
        );
      case 'checkbox':
        return (
          <div className="flex items-center space-x-2">
            <Checkbox id={field.id} checked={!!formData[field.id]} onCheckedChange={(checked) => handleInputChange(field.id, !!checked)} required={field.required} disabled={form.isArchived} />
            <Label htmlFor={field.id} className="font-normal">{field.label}</Label> 
          </div>
        );
      default:
        return <p className="text-red-500">Unsupported field type: {field.type}</p>;
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" disabled={!shareableLink}><Share2 className="mr-2 h-4 w-4" /> Share Form</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Share this Form</AlertDialogTitle>
              <AlertDialogDescription>
                Copy the link below to share this form with others.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-2">
              <Input type="text" readOnly value={shareableLink} className="w-full" />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Close</AlertDialogCancel>
              <AlertDialogAction onClick={copyShareLink}>Copy Link</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <Card className={`shadow-xl ${form.isArchived ? 'border-amber-500 border-2 bg-amber-50/50' : ''}`}>
        <CardHeader className={`text-center ${form.isArchived ? 'bg-amber-100/70' : 'bg-muted/30'}`}>
          {form.isArchived && (
            <div className="flex items-center justify-center text-amber-700 mb-2">
              <ShieldAlert className="h-6 w-6 mr-2" />
              <span className="font-semibold">This form is archived.</span>
            </div>
          )}
          <CardTitle className="font-headline text-3xl text-primary">{form.title}</CardTitle>
          {form.description && <CardDescription className="text-lg mt-2">{form.description}</CardDescription>}
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleProceedToESign} className="space-y-6">
            {form.fields.map(field => (
              <div key={field.id}>
                {field.type !== 'checkbox' && (
                  <Label htmlFor={field.id} className="block text-md font-medium mb-1.5">
                    {field.label}
                    {field.required && <span className="text-destructive ml-1">*</span>}
                  </Label>
                )}
                {renderField(field)}
              </div>
            ))}
            <Button type="submit" className="w-full" disabled={isSubmitting || form.isArchived}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              {isSubmitting ? "Processing..." : (form.isArchived ? "Archived - Cannot Submit" : "Proceed to eSign")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Aadhaar eSign OTP Modal Simulation */}
      <AlertDialog open={showESignOtpModal} onOpenChange={setShowESignOtpModal}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center">
              <LockKeyhole className="mr-2 h-5 w-5 text-primary" /> Aadhaar eSign Verification (Simulation)
            </AlertDialogTitle>
            <AlertDialogDescription>
              To securely eSign and submit your response, please enter the OTP.
              In a real scenario, this would be sent to your Aadhaar registered mobile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-2">
            {mockESignOtp && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-700">
                    <p><strong>Simulation Only:</strong></p>
                    <p>Enter this OTP for eSign: <span className="font-bold">{mockESignOtp}</span></p>
                </div>
            )}
            <div>
              <Label htmlFor="esignOtp">eSign OTP</Label>
              <Input 
                id="esignOtp" 
                type="text" 
                value={enteredESignOtp} 
                onChange={(e) => setEnteredESignOtp(e.target.value)} 
                placeholder="Enter 6-digit OTP" 
                maxLength={6}
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowESignOtpModal(false)} disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleFinalSubmitWithOtp} disabled={isSubmitting || !enteredESignOtp}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Verify & Finalize Submission
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}

