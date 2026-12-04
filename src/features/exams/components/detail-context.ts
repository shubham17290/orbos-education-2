'use client';
import { createContext, useContext } from 'react';
import type { Examination, EditableTable, SyllabusNode } from '../types';
import type { EditorRequest } from './record-editor';
export interface ExaminationActions {
  exam: Examination;
  readOnly: boolean;
  edit: (request: EditorRequest) => void;
  remove: (table: EditableTable, id: string, title: string) => void;
  updateNode: (node: SyllabusNode, status: SyllabusNode['status']) => void;
}
export const DetailContext = createContext<ExaminationActions | null>(null);
export function useExamDetail() {
  const value = useContext(DetailContext);
  if (!value) throw new Error('Examination detail context is required.');
  return value;
}
