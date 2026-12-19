import { Grade, GRADES } from './progress.service';
export function parseGrade(value: string | null): Grade | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase().replace(/-/g, ' ');
  return GRADES.find(grade => grade.toLowerCase() === normalized);
}
