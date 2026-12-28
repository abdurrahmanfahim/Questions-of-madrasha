const MESSAGE =
  'আপনার কাছে বেফাক বা হাইআতুল উলয়ার পুরোনো প্রশ্নপত্র আছে? জমা দিন, ছাত্র-শিক্ষক সবাই উপকৃত হবেন।';

/** Shares the direct link to the upload form. Returns a note to show, or null. */
export async function shareSubmitLink(): Promise<string | null> {
  const url = `${window.location.origin}/submit`;
  try {
    if (navigator.share) {
      await navigator.share({ title: 'পুরোনো প্রশ্নপত্র জমা দিন', text: MESSAGE, url });
      return null;
    }
    await navigator.clipboard.writeText(`${MESSAGE}\n${url}`);
    return 'লিংক কপি হয়েছে';
  } catch (err) {
    return (err as Error).name === 'AbortError' ? null : 'শেয়ার করা যায়নি';
  }
}
