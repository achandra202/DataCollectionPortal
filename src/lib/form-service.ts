// src/lib/form-service.ts
import pool from '@/lib/db';
import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import type { Form, FormField, FormShareUser } from '@/lib/types';

interface FormRow extends RowDataPacket {
  id: number;
  title: string;
  description: string | null;
  created_by_user_id: string | null;
  is_archived: number; // 0 or 1 for boolean
  created_at: string;
  updated_at: string;
}

interface FormFieldRow extends RowDataPacket {
  id: number;
  form_id: number;
  client_field_id: string;
  label: string;
  type: string;
  placeholder: string | null;
  options: string | null; // JSON string from DB
  required: number; // 0 or 1 for boolean
  order_index: number;
}

interface FormSubmissionRow extends RowDataPacket {
  id: number;
  form_id: number;
  submitted_by_user_id: string | null;
  submitted_at: string;
}

interface FormSubmissionDataRow extends RowDataPacket {
  id: number;
  submission_id: number;
  field_client_id: string;
  value: string | null;
}

interface FormShareRow extends RowDataPacket {
  share_id: number;
  form_id: number;
  user_id: string;
  permission: string;
  created_at: string;
  // Fields from joined users table
  user_name: string | null;
  email: string;
  role: 'admin' | 'user';
  lab_name: string | null;
  designation: string | null;
  mobile_no: string | null;
  avatarUrl: string | null; // Assuming users table might have avatar_url
}


export async function createForm(title: string, description: string | undefined, fields: FormField[], createdByUserId: string): Promise<number> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [formResult] = await connection.execute<ResultSetHeader>(
      'INSERT INTO forms (title, description, created_by_user_id, is_archived) VALUES (?, ?, ?, ?)',
      [title, description || null, createdByUserId, false] 
    );
    const formId = formResult.insertId;

    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];
      await connection.execute(
        'INSERT INTO form_fields (form_id, client_field_id, label, type, placeholder, options, required, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          formId,
          field.id, 
          field.label,
          field.type,
          field.placeholder || null,
          field.options ? JSON.stringify(field.options) : null,
          field.required || false,
          i, 
        ]
      );
    }

    await connection.commit();
    return formId;
  } catch (error) {
    await connection.rollback();
    console.error('Error creating form:', error);
    throw error; 
  } finally {
    connection.release();
  }
}

async function mapRowsToForms(rows: FormRow[]): Promise<Form[]> {
  const forms: Form[] = [];
  for (const row of rows) {
    const [fieldRows] = await pool.execute<FormFieldRow[]>(
      'SELECT client_field_id, label, type, placeholder, options, required, order_index FROM form_fields WHERE form_id = ? ORDER BY order_index',
      [row.id]
    );
    forms.push({
      id: row.id,
      title: row.title,
      description: row.description || undefined,
      fields: fieldRows.map(fr => ({
        id: fr.client_field_id,
        label: fr.label,
        type: fr.type as FormField['type'],
        placeholder: fr.placeholder || undefined,
        options: fr.options ? JSON.parse(fr.options) : undefined,
        required: !!fr.required,
      })),
      createdBy: row.created_by_user_id || 'unknown',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      isArchived: !!row.is_archived,
      submissionsCount: 0, 
    });
  }
  return forms;
}

export async function getAllForms(includeArchived = false): Promise<Form[]> {
  let query = 'SELECT id, title, description, created_by_user_id, is_archived, DATE_FORMAT(created_at, \'%Y-%m-%dT%TZ\') AS createdAt, DATE_FORMAT(updated_at, \'%Y-%m-%dT%TZ\') AS updatedAt FROM forms';
  const queryParams: any[] = [];

  if (!includeArchived) {
    query += ' WHERE is_archived = ?';
    queryParams.push(false);
  }
  query += ' ORDER BY created_at DESC';

  const [rows] = await pool.execute<FormRow[]>(query, queryParams);
  return mapRowsToForms(rows);
}

export async function getArchivedForms(): Promise<Form[]> {
  const [rows] = await pool.execute<FormRow[]>('SELECT id, title, description, created_by_user_id, is_archived, DATE_FORMAT(created_at, \'%Y-%m-%dT%TZ\') AS createdAt, DATE_FORMAT(updated_at, \'%Y-%m-%dT%TZ\') AS updatedAt FROM forms WHERE is_archived = TRUE ORDER BY updated_at DESC');
  return mapRowsToForms(rows);
}


export async function getFormById(id: number): Promise<Form | null> {
  const [formRows] = await pool.execute<FormRow[]>('SELECT id, title, description, created_by_user_id, is_archived, DATE_FORMAT(created_at, \'%Y-%m-%dT%TZ\') AS createdAt, DATE_FORMAT(updated_at, \'%Y-%m-%dT%TZ\') AS updatedAt FROM forms WHERE id = ?', [id]);
  if (formRows.length === 0) {
    return null;
  }
  const formRow = formRows[0];

  const [fieldRows] = await pool.execute<FormFieldRow[]>(
    'SELECT client_field_id, label, type, placeholder, options, required, order_index FROM form_fields WHERE form_id = ? ORDER BY order_index',
    [id]
  );

  return {
    id: formRow.id,
    title: formRow.title,
    description: formRow.description || undefined,
    fields: fieldRows.map(fr => ({
      id: fr.client_field_id,
      label: fr.label,
      type: fr.type as FormField['type'],
      placeholder: fr.placeholder || undefined,
      options: fr.options ? JSON.parse(fr.options) : undefined,
      required: !!fr.required,
    })),
    createdBy: formRow.created_by_user_id || 'unknown',
    createdAt: formRow.created_at,
    updatedAt: formRow.updated_at,
    isArchived: !!formRow.is_archived,
    submissionsCount: 0, 
  };
}

export async function submitFormData(formId: number, data: Record<string, any>, submittedByUserId?: string): Promise<number> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [formStatusRows] = await pool.execute<FormRow[]>('SELECT is_archived FROM forms WHERE id = ?', [formId]);
    if (formStatusRows.length === 0) {
        throw new Error('Form not found.');
    }
    if (formStatusRows[0].is_archived) {
        throw new Error('Cannot submit to an archived form.');
    }


    const [submissionResult] = await connection.execute<ResultSetHeader>(
      'INSERT INTO form_submissions (form_id, submitted_by_user_id) VALUES (?, ?)',
      [formId, submittedByUserId || null]
    );
    const submissionId = submissionResult.insertId;

    for (const fieldClientId in data) {
      if (Object.prototype.hasOwnProperty.call(data, fieldClientId)) {
        const value = data[fieldClientId];
        await connection.execute(
          'INSERT INTO form_submission_data (submission_id, field_client_id, value) VALUES (?, ?, ?)',
          [submissionId, fieldClientId, typeof value === 'boolean' ? (value ? 'true' : 'false') : String(value)]
        );
      }
    }

    await connection.commit();
    return submissionId;
  } catch (error) {
    await connection.rollback();
    console.error('Error submitting form data:', error);
    throw error;
  } finally {
    connection.release();
  }
}

export async function getFormSubmissions(formId: number): Promise<any[]> {
   const [submissionRows] = await pool.execute<FormSubmissionRow[]>(
    'SELECT id, form_id, submitted_by_user_id, DATE_FORMAT(submitted_at, \'%Y-%m-%dT%TZ\') AS submittedAt FROM form_submissions WHERE form_id = ? ORDER BY submitted_at DESC', [formId]
  );

  const results = [];
  for (const subRow of submissionRows) {
    const [dataRows] = await pool.execute<FormSubmissionDataRow[]>(
      'SELECT field_client_id, value FROM form_submission_data WHERE submission_id = ?',
      [subRow.id]
    );
    const submissionData: Record<string, any> = {};
    dataRows.forEach(dr => {
      submissionData[dr.field_client_id] = dr.value; 
    });
    results.push({
      id: subRow.id,
      formId: subRow.form_id,
      submittedAt: subRow.submitted_at,
      submittedBy: subRow.submitted_by_user_id,
      data: submissionData,
    });
  }
  return results;
}


export async function updateForm(formId: number, title: string, description: string | undefined, fields: FormField[], updatedByUserId: string): Promise<boolean> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.execute(
      'UPDATE forms SET title = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
      [title, description || null, formId]
    );

    await connection.execute('DELETE FROM form_fields WHERE form_id = ?', [formId]);

    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];
      await connection.execute(
        'INSERT INTO form_fields (form_id, client_field_id, label, type, placeholder, options, required, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          formId,
          field.id,
          field.label,
          field.type,
          field.placeholder || null,
          field.options ? JSON.stringify(field.options) : null,
          field.required || false,
          i,
        ]
      );
    }

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    console.error(`Error updating form ${formId}:`, error);
    throw error;
  } finally {
    connection.release();
  }
}

export async function archiveForm(formId: number): Promise<boolean> {
  const [result] = await pool.execute<ResultSetHeader>(
    'UPDATE forms SET is_archived = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [formId]
  );
  return result.affectedRows > 0;
}

export async function unarchiveForm(formId: number): Promise<boolean> {
  const [result] = await pool.execute<ResultSetHeader>(
    'UPDATE forms SET is_archived = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [formId]
  );
  return result.affectedRows > 0;
}

// Form Sharing Service Functions
export async function shareFormWithUser(formId: number, userId: string, permission: string): Promise<boolean> {
  try {
    // Use INSERT IGNORE to prevent errors if the share already exists. 
    // Or, you could SELECT first, then INSERT or UPDATE. For simplicity, INSERT IGNORE is used.
    // A more robust approach might be to specifically update the permission if the (formId, userId) pair exists.
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT IGNORE INTO form_shares (form_id, user_id, permission) VALUES (?, ?, ?)',
      [formId, userId, permission]
    );
    // If you want to update permission if it already exists, you'd do:
    // INSERT INTO form_shares (form_id, user_id, permission) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE permission = VALUES(permission)
    return result.affectedRows > 0 || result.warningStatus === 0; // affectedRows might be 0 if ignored, warningStatus 0 means no warning
  } catch (error) {
    console.error(`Error sharing form ${formId} with user ${userId}:`, error);
    throw error;
  }
}

export async function unshareFormWithUser(formId: number, userId: string, permission?: string): Promise<boolean> {
  try {
    let query = 'DELETE FROM form_shares WHERE form_id = ? AND user_id = ?';
    const params: (string | number)[] = [formId, userId];
    if (permission) {
      query += ' AND permission = ?';
      params.push(permission);
    }
    const [result] = await pool.execute<ResultSetHeader>(query, params);
    return result.affectedRows > 0;
  } catch (error) {
    console.error(`Error unsharing form ${formId} from user ${userId}:`, error);
    throw error;
  }
}

export async function getFormShares(formId: number): Promise<FormShareUser[]> {
  try {
    const [rows] = await pool.execute<FormShareRow[]>(
      `SELECT fs.permission, u.user_id, u.user_name, u.email, u.role, u.lab_name, u.designation, u.mobile_no 
       FROM form_shares fs 
       JOIN users u ON fs.user_id = u.user_id 
       WHERE fs.form_id = ?`,
      [formId]
    );
    return rows.map(row => ({
      id: row.user_id,
      name: row.user_name || undefined,
      email: row.email,
      role: row.role,
      lab_name: row.lab_name || undefined,
      designation: row.designation || undefined,
      mobile_no: row.mobile_no || undefined,
      avatarUrl: row.avatarUrl || undefined, // Assuming avatarUrl might be in users table
      permission: row.permission,
    }));
  } catch (error) {
    console.error(`Error fetching shares for form ${formId}:`, error);
    throw error;
  }
}
