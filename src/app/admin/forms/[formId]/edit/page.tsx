// src/app/admin/forms/[formId]/edit/page.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { Form, FormField, FormFieldType } from "@/lib/types";
import { PlusCircle, Trash2, Save, ArrowLeft, Loader2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast"; 

const fieldTypes: { value: FormFieldType; label: string }[] = [
  { value: 'text', label: 'Text Input' },
  { value: 'textarea', label: 'Text Area' },
  { value: 'email', label: 'Email' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkbox' },
];

export default function EditFormPage() {
  const { user, isLoading: userLoading } = useCurrentUser();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const formIdParam = params.formId as string;

  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [fields, setFields] = useState<FormField[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingForm, setIsLoadingForm] = useState(true);
  const [originalForm, setOriginalForm] = useState<Form | null>(null);

  useEffect(() => {
    if (!userLoading && (!user || user.role !== 'admin')) {
      toast({ title: "Access Denied", description: "You must be an admin to edit forms.", variant: "destructive" });
      router.push('/dashboard');
    }
  }, [user, userLoading, router, toast]);

  useEffect(() => {
    const formIdNum = parseInt(formIdParam, 10);
    if (formIdParam && !isNaN(formIdNum) && user?.role === 'admin') {
      setIsLoadingForm(true);
      fetch(`/api/forms/${formIdNum}`)
        .then(res => {
          if (!res.ok) {
            throw new Error(`Form not found or error fetching: ${res.status}`);
          }
          return res.json();
        })
        .then((data: Form) => {
          setOriginalForm(data);
          setFormTitle(data.title);
          setFormDescription(data.description || "");
          setFields(data.fields.map(f => ({...f, id: f.id || `field-${Date.now()}-${Math.random().toString(36).substr(2, 5)}` }))); // Ensure client-side IDs if missing
        })
        .catch(error => {
          console.error("Error fetching form for edit:", error);
          toast({ title: "Form Not Found", description: "The form you are trying to edit does not exist or an error occurred.", variant: "destructive" });
          router.push('/dashboard');
        })
        .finally(() => setIsLoadingForm(false));
    } else if (formIdParam && user?.role === 'admin') { // formIdParam exists but is not a valid number
        toast({ title: "Invalid Form ID", description: "The form ID in the URL is not valid for editing.", variant: "destructive" });
        router.push('/dashboard');
        setIsLoadingForm(false);
    }
  }, [formIdParam, user, router, toast]);


  const addField = () => {
    setFields([...fields, { id: `field-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`, label: "", type: "text", required: false }]);
  };

  const updateField = (index: number, updatedField: Partial<FormField>) => {
    const newFields = [...fields];
    newFields[index] = { ...newFields[index], ...updatedField };
    if (updatedField.type && !['dropdown', 'radio'].includes(updatedField.type)) {
      delete newFields[index].options;
    } else if (updatedField.type && ['dropdown', 'radio'].includes(updatedField.type) && !newFields[index].options) {
      newFields[index].options = [{id: `opt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`, label: "", value: ""}];
    }
    setFields(newFields);
  };

  const removeField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const addOption = (fieldIndex: number) => {
    const newFields = [...fields];
    if (!newFields[fieldIndex].options) newFields[fieldIndex].options = [];
    newFields[fieldIndex].options!.push({ id: `opt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`, label: "", value: "" });
    setFields(newFields);
  }

 const updateOption = (fieldIndex: number, optionIndex: number, updatedOption: {label?: string, value?: string}) => {
    const newFields = [...fields];
    if(newFields[fieldIndex].options) {
      const currentOption = newFields[fieldIndex].options![optionIndex];
      newFields[fieldIndex].options![optionIndex] = { 
        ...currentOption, 
        label: updatedOption.label !== undefined ? updatedOption.label : currentOption.label,
        value: updatedOption.value !== undefined ? updatedOption.value : currentOption.value,
      };
      // If value is explicitly set to empty, use label. If label is also empty, it's an empty value.
      if (updatedOption.value === "" && newFields[fieldIndex].options![optionIndex].label !== "") {
         newFields[fieldIndex].options![optionIndex].value = newFields[fieldIndex].options![optionIndex].label;
      } else if (updatedOption.label !== undefined && (currentOption.value === currentOption.label || currentOption.value === "" ) ) {
         // If label changes and value was same as old label or empty, update value to new label
         newFields[fieldIndex].options![optionIndex].value = newFields[fieldIndex].options![optionIndex].label;
      }
      setFields(newFields);
    }
  }

  const removeOption = (fieldIndex: number, optionIndex: number) => {
    const newFields = [...fields];
    if(newFields[fieldIndex].options) {
      newFields[fieldIndex].options = newFields[fieldIndex].options!.filter((_, i) => i !== optionIndex);
      setFields(newFields);
    }
  }

  const handleSaveForm = async () => {
    if (!originalForm || !user) {
      toast({ title: "Error", description: "Cannot save form. Initial data or user missing.", variant: "destructive"});
      return;
    }
    if (!formTitle.trim()) {
      toast({ title: "Validation Error", description: "Form title is required.", variant: "destructive" });
      return;
    }
    if (fields.some(f => !f.label.trim())) {
      toast({ title: "Validation Error", description: "All field labels are required.", variant: "destructive" });
      return;
    }

    setIsSaving(true);
    
    const formPayload = {
      title: formTitle,
      description: formDescription,
      fields: fields.map(f => ({ // Ensure options values are set correctly
        ...f,
        options: f.options?.map(opt => ({
            ...opt,
            value: opt.value.trim() === "" ? opt.label : opt.value,
        }))
      })),
      updatedByUserId: user.id, // Or a more specific 'updatedByUserId' if your backend supports it
    };

    try {
      const response = await fetch(`/api/forms/${originalForm.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formPayload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Server error: ${response.status}`);
      }
      
      toast({ title: "Form Updated", description: `"${formTitle}" has been successfully updated.`, variant: "default" });
      router.push('/dashboard');
    } catch (error) {
      console.error("Failed to update form:", error);
      toast({ title: "Update Failed", description: (error as Error).message || "Could not update the form.", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  if (userLoading || isLoadingForm) {
     return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg">Loading form editor...</p>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    // This case should be handled by the redirect in useEffect, but as a fallback:
    return <div className="text-center py-10"><p>Access Denied.</p></div>; 
  }
  
  if (!originalForm && !isLoadingForm) {
     return (
      <div className="text-center py-10">
        <h1 className="font-headline text-2xl font-semibold text-destructive">Form Not Found</h1>
        <p>The form you tried to edit could not be loaded.</p>
        <Button onClick={() => router.push('/dashboard')} variant="outline" className="mt-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Go to Dashboard
        </Button>
      </div>
    );
  }


  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-semibold text-primary">Edit Form</h1>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Form Details</CardTitle>
          <CardDescription>Update the title and description for your form.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="formTitle">Form Title</Label>
            <Input id="formTitle" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="e.g., Annual Feedback Survey" />
          </div>
          <div>
            <Label htmlFor="formDescription">Form Description (Optional)</Label>
            <Textarea id="formDescription" value={formDescription} onChange={(e) => setFormDescription(e.target.value)} placeholder="A brief description of the form's purpose." />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Form Fields</CardTitle>
          <CardDescription>Modify the fields for your form.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {fields.map((field, index) => (
            <Card key={field.id} className="p-4 bg-secondary/30">
               <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                <div>
                  <Label htmlFor={`field-label-${index}`}>Field Label</Label>
                  <Input id={`field-label-${index}`} value={field.label} onChange={(e) => updateField(index, { label: e.target.value })} placeholder="e.g., Your Name" />
                </div>
                <div>
                  <Label htmlFor={`field-type-${index}`}>Field Type</Label>
                  <Select value={field.type} onValueChange={(value) => updateField(index, { type: value as FormFieldType })}>
                    <SelectTrigger id={`field-type-${index}`}>
                      <SelectValue placeholder="Select field type" />
                    </SelectTrigger>
                    <SelectContent>
                      {fieldTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end space-x-2 h-full">
                   <label className="flex items-center space-x-2 cursor-pointer pt-6">
                    <input type="checkbox" checked={!!field.required} onChange={(e) => updateField(index, { required: e.target.checked })} className="form-checkbox h-5 w-5 text-primary rounded focus:ring-primary"/>
                    <span>Required</span>
                  </label>
                  <Button variant="destructive" size="icon" onClick={() => removeField(index)} aria-label="Remove field">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {['dropdown', 'radio'].includes(field.type) && (
                <div className="mt-4 space-y-2 pl-2 border-l-2 border-primary/50 ml-2">
                  <Label className="font-medium">Options</Label>
                  {field.options?.map((option, optIndex) => (
                    <div key={option.id} className="flex items-center space-x-2">
                      <Input value={option.label} onChange={(e) => updateOption(index, optIndex, { label: e.target.value })} placeholder="Option Label" className="flex-1"/>
                      <Input value={option.value} onChange={(e) => updateOption(index, optIndex, { value: e.target.value })} placeholder="Option Value (uses label if empty)" className="flex-1"/>
                      <Button variant="ghost" size="icon" onClick={() => removeOption(index, optIndex)} aria-label="Remove option">
                        <Trash2 className="h-4 w-4 text-destructive/70 hover:text-destructive" />
                      </Button>
                    </div>
                  ))}
                  <Button variant="outline" size="sm" onClick={() => addOption(index)}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Option
                  </Button>
                </div>
              )}
              {['text', 'textarea', 'email', 'number'].includes(field.type) && (
                <div className="mt-4">
                  <Label htmlFor={`field-placeholder-${index}`}>Placeholder (Optional)</Label>
                  <Input id={`field-placeholder-${index}`} value={field.placeholder || ''} onChange={(e) => updateField(index, { placeholder: e.target.value })} placeholder="e.g., Enter your full name" />
                </div>
              )}
            </Card>
          ))}
          <Button variant="outline" onClick={addField}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Field
          </Button>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSaveForm} disabled={isSaving || !user}>
          {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          {isSaving ? "Saving Changes..." : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
