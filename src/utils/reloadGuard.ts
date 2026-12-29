// ফর্ম খোলা থাকলে নতুন ভার্সনের রিলোড আটকে রাখে, বন্ধ হলে তখন রিলোড করে
let held = false;
let pending: (() => void) | null = null;

export function holdReload(value: boolean) {
  held = value;
  if (!held && pending) pending();
}

export function reloadWhenSafe(reload: () => void) {
  if (held) pending = reload;
  else reload();
}
