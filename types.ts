export enum DomainType {
  SOFTWARE = 'Software/Technology',
  RETAIL = 'Retail/Store',
  SERVICE = 'Service/Consulting',
  MANUFACTURING = 'Manufacturing/Logistics',
  FOOD_BEVERAGE = 'Food & Beverage',
  HEALTH = 'Health & Wellness',
  EDUCATION = 'Education/Training',
  CUSTOM = 'Custom',
}

export type FieldType = 'text' | 'number' | 'select' | 'textarea';

export interface SelectOption {
  label: string;
  value: string;
  title?: string;
}

export interface FormField {
  id: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: (string | SelectOption)[]; // For select inputs
  required?: boolean;
  helperText?: string;
  defaultValue?: string | number;
  // Validation props
  min?: number;
  max?: number;
  step?: number | string;
  isInteger?: boolean;
}

export interface DomainConfig {
  key: DomainType;
  label: string;
  icon: string;
  fields: FormField[];
}

export interface UserInputData {
  businessName: string;
  location: string;
  notes: string;
  domain: DomainType;
  [key: string]: string | number; // Dynamic fields
}

export interface EstimationItem {
  category: string;
  item: string;
  quantity: string;
  estimatedCost: string;
  notes: string;
}

export interface BoEResponse {
  businessType: string;
  summary: string;
  highLevelDesign: string[];
  estimations: EstimationItem[];
  techStack: string[];
  mermaidDiagram: string;
}