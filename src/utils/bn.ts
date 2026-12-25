/** Show numbers with Bengali digits (display only; data and file names stay unchanged). */
export function toBn(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
}
