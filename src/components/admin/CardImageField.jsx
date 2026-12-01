import React, { useState } from 'react';
import ImageField from './kit/ImageField';
import { uploadImageNow, toastError } from '../../utils/adminApi';

// Imagem própria do CARD (lista de publicações), separada da imagem do topo da página.
// A equipe envia uma foto no formato do card e outra no formato do topo, cada uma bem
// enquadrada. Vazio: o card usa a imagem principal. Fica em extra_data.card_image.
//
//   <CardImageField value={form.card_image} onChange={(url) => setForm(f => ({ ...f, card_image: url }))} />
export default function CardImageField({ value, onChange, onUploading }) {
  const [busy, setBusy] = useState(false);
  const pick = async (file) => {
    setBusy(true); onUploading?.(true);
    try { const url = await uploadImageNow(file); if (url) onChange(url); }
    catch (err) { toastError(err); }
    finally { setBusy(false); onUploading?.(false); }
  };
  return (
    <ImageField
      label={busy ? 'Enviando...' : 'Imagem do card (opcional)'}
      hint="Aparece só na lista, no card. Use uma foto na proporção 4:3 (ex.: 800×600). Sem ela, o card usa a imagem principal."
      value={value || ''}
      onFile={pick}
      onRemove={() => onChange('')}
      aspect="h-36"
    />
  );
}
