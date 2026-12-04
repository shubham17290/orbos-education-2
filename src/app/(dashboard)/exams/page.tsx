import { redirect } from 'next/navigation';
/** Keep Phase 00 links working at the new canonical examination workspace. */
export default function ExamsAlias() {
  redirect('/examinations');
}
