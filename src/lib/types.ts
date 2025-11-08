export type UserRole = 'admin' | 'user';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected';

export interface User {
  id: string; 
  name?: string; // This corresponds to userName in UserRegistrationData
  email: string;
  role: UserRole;
  avatarUrl?: string;
  lab_name?: string;
  designation?: string;
  mobile_no: string;
  registrationStatus?: RegistrationStatus;
  createdAt?: string; // ISO Date string
  updatedAt?: string; // ISO Date string
}

export interface FormFieldOption {
  id: string; 
  label: string;
  value: string;
}

export type FormFieldType = 'text' | 'textarea' | 'dropdown' | 'radio' | 'checkbox' | 'email' | 'number' | 'date';

export interface FormField {
  id: string; 
  label: string;
  type: FormFieldType;
  placeholder?: string;
  options?: FormFieldOption[];
  required?: boolean;
  validation?: {
    minLength?: number;
    maxLength?: number;
    pattern?: string; // regex
  };
}

export interface Form {
  id: number; 
  title: string;
  description?: string;
  fields: FormField[];
  createdBy: string; 
  createdAt: string; // ISO Date string
  updatedAt: string; // ISO Date string
  isArchived?: boolean; 
  submissionsCount?: number; 
}

export interface FormSubmission {
  id: number; 
  formId: number; 
  submittedAt: string; // ISO Date string
  data: Record<string, any>; // Field ID (client_field_id) -> Value
  submittedBy?: string; 
}

export interface FormShareUser extends User {
  permission: string;
}

// For user registration form
export interface UserRegistrationData {
  userName: string; // Corresponds to "Name"
  email: string;
  password?: string; // Made optional here as it's handled, but required for submission
  mobileNo: string;
  labName: string;
  designation: string;
}

// For OTP verification step, if we pass data between steps
export interface RegistrationWithOtpData extends UserRegistrationData {
  emailOtp: string;
  mobileOtp: string;
}
