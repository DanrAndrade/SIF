// "Venda de Sementes" -> "venda-de-sementes" (endereço de cada aba, usado nos links do menu)
export const tabSlug = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
