// src/app/admin/forms/[formId]/results/page.tsx
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { Form, FormSubmission } from "@/lib/types"; // Assuming FormSubmission type exists
import { ArrowLeft, BarChart2, Download, Eye, Loader2, TableIcon } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, PieChart, Pie, Cell } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Mock form data (replace with actual data fetching)
const mockForms: Form[] = [
  { 
    id: 'form-1', 
    title: 'Research Grant Application', 
    fields: [
      { id: 'f1-name', label: 'Full Name', type: 'text' },
      { id: 'f1-email', label: 'Email Address', type: 'email' },
      { id: 'f1-department', label: 'Department', type: 'dropdown', options: [{id:'d1', label: 'Physics', value: 'physics'}, {id:'d2', label: 'Chemistry', value: 'chemistry'}, {id:'d3', label: 'Biology', value: 'biology'}] },
      { id: 'f1-ethics', label: 'Ethics Approval Required', type: 'radio', options: [{id:'e1',label: 'Yes', value: 'yes'}, {id:'e2',label: 'No', value: 'no'}] },
    ], 
    createdBy: 'admin-user-123', 
    createdAt: new Date().toISOString(), 
    updatedAt: new Date().toISOString() 
  },
];

// Mock submission data
const mockSubmissions: FormSubmission[] = [
  { id: 'sub-1', formId: 'form-1', submittedAt: new Date(2024, 5, 10).toISOString(), data: { 'f1-name': 'Alice Wonderland', 'f1-email': 'alice@example.com', 'f1-department': 'physics', 'f1-ethics': 'yes' } },
  { id: 'sub-2', formId: 'form-1', submittedAt: new Date(2024, 5, 11).toISOString(), data: { 'f1-name': 'Bob The Builder', 'f1-email': 'bob@example.com', 'f1-department': 'chemistry', 'f1-ethics': 'no' } },
  { id: 'sub-3', formId: 'form-1', submittedAt: new Date(2024, 5, 12).toISOString(), data: { 'f1-name': 'Charlie Brown', 'f1-email': 'charlie@example.com', 'f1-department': 'physics', 'f1-ethics': 'yes' } },
  { id: 'sub-4', formId: 'form-1', submittedAt: new Date(2024, 5, 13).toISOString(), data: { 'f1-name': 'Diana Prince', 'f1-email': 'diana@example.com', 'f1-department': 'biology', 'f1-ethics': 'yes' } },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82Ca9D'];

export default function FormResultsPage() {
  const { user, isLoading: userLoading } = useCurrentUser();
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const formId = params.formId as string;

  const [form, setForm] = useState<Form | null>(null);
  const [submissions, setSubmissions] = useState<FormSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userLoading && (!user || user.role !== 'admin')) {
      toast({ title: "Access Denied", description: "You must be an admin to view form results.", variant: "destructive" });
      router.push('/dashboard');
    }
  }, [user, userLoading, router, toast]);
  
  useEffect(() => {
    if (formId && user?.role === 'admin') {
      setIsLoading(true);
      // Simulate API calls
      setTimeout(() => {
        const foundForm = mockForms.find(f => f.id === formId);
        setForm(foundForm || null);
        
        const foundSubmissions = mockSubmissions.filter(s => s.formId === formId);
        setSubmissions(foundSubmissions);

        if (!foundForm) {
          toast({ title: "Form Not Found", description: "The requested form results could not be found.", variant: "destructive" });
        }
        setIsLoading(false);
      }, 1000);
    }
  }, [formId, user, toast]);


  const getChartDataForField = (fieldId: string, fieldType: 'dropdown' | 'radio') => {
    const counts: Record<string, number> = {};
    submissions.forEach(submission => {
      const value = submission.data[fieldId];
      if (value) {
        counts[value] = (counts[value] || 0) + 1;
      }
    });
    const field = form?.fields.find(f => f.id === fieldId);
    return field?.options?.map(option => ({
      name: option.label,
      value: counts[option.value] || 0,
    })).filter(d => d.value > 0) || [];
  };


  if (userLoading || isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4 text-lg font-semibold">Loading Results...</p>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return null; // Or a more explicit access denied message
  }

  if (!form) {
    return (
      <div className="text-center py-10">
        <h1 className="font-headline text-2xl font-semibold text-destructive">Form Not Found</h1>
        <Button onClick={() => router.push('/admin/dashboard')} variant="outline" className="mt-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Go to Admin Dashboard
        </Button>
      </div>
    );
  }
  
  const chartableFields = form.fields.filter(field => field.type === 'dropdown' || field.type === 'radio');

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-3xl font-semibold text-primary">Results: {form.title}</h1>
        <div className="space-x-2">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
          <Button variant="outline" onClick={() => alert("Download CSV functionality to be implemented.")}>
            <Download className="mr-2 h-4 w-4" /> Download CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Summary</CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-3 gap-4">
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Total Submissions</p>
            <p className="text-3xl font-bold">{submissions.length}</p>
          </div>
           <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Form Fields</p>
            <p className="text-3xl font-bold">{form.fields.length}</p>
          </div>
           <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Last Submission</p>
            <p className="text-xl font-bold">
              {submissions.length > 0 ? new Date(submissions.reduce((latest, current) => new Date(latest.submittedAt) > new Date(current.submittedAt) ? latest : current).submittedAt).toLocaleDateString() : 'N/A'}
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="charts" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:w-1/2">
          <TabsTrigger value="charts"><BarChart2 className="mr-2 h-4 w-4"/>Charts</TabsTrigger>
          <TabsTrigger value="table"><TableIcon className="mr-2 h-4 w-4"/>Table View</TabsTrigger>
        </TabsList>
        <TabsContent value="charts">
          {chartableFields.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-6 mt-6">
              {chartableFields.map(field => {
                const chartData = getChartDataForField(field.id, field.type as 'dropdown' | 'radio');
                if (chartData.length === 0) return null;
                return (
                  <Card key={field.id}>
                    <CardHeader>
                      <CardTitle className="font-headline text-lg">{field.label} Distribution</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        {field.type === 'dropdown' ? (
                           <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Bar dataKey="value" fill="hsl(var(--primary))" name="Count" />
                          </BarChart>
                        ) : ( // Radio buttons as Pie chart
                          <PieChart>
                            <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} labelLine={false}
                              label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
                                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                                const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
                                const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));
                                return (
                                  <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize={12}>
                                    {`${(percent * 100).toFixed(0)}%`}
                                  </text>
                                );
                              }}>
                              {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                          </PieChart>
                        )}
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="mt-6">
              <CardContent className="pt-6 text-center text-muted-foreground">
                No chartable fields (dropdowns or radio buttons with data) found for this form.
              </CardContent>
            </Card>
          )}
        </TabsContent>
        <TabsContent value="table">
           <Card className="mt-6">
            <CardHeader>
              <CardTitle className="font-headline">Raw Submissions Data</CardTitle>
              <CardDescription>View all individual submissions.</CardDescription>
            </CardHeader>
            <CardContent>
              {submissions.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Submission Date</TableHead>
                        {form.fields.map(field => (
                          <TableHead key={field.id}>{field.label}</TableHead>
                        ))}
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {submissions.map(submission => (
                        <TableRow key={submission.id}>
                          <TableCell>{new Date(submission.submittedAt).toLocaleString()}</TableCell>
                          {form.fields.map(field => (
                            <TableCell key={field.id}>
                              {typeof submission.data[field.id] === 'boolean' ? 
                                (submission.data[field.id] ? 'Yes' : 'No') : 
                                (submission.data[field.id] || 'N/A')}
                            </TableCell>
                          ))}
                          <TableCell>
                            <Button variant="ghost" size="sm" onClick={() => alert(`View details for submission ${submission.id}`)}>
                              <Eye className="h-4 w-4"/>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                 <p className="text-center text-muted-foreground py-4">No submissions yet for this form.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
