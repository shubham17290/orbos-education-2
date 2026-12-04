import { redirect } from 'next/navigation';
// Keep Phase 01's original URL as an alias of the Phase 00 domain route.
export default function ExaminationsAlias() {
  redirect('/exams');
}
