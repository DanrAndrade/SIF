/** @type {import('tailwindcss').Config} */
export default {
  // Efeitos de hover só em aparelhos com mouse: no celular nada fica "preso" depois do toque
  future: { hoverOnlyWhenSupported: true },
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Fontes centralizadas: trocar a fonte do site inteiro = mudar as
      // variáveis --sif-font-* em src/index.css (ver "TIPOGRAFIA" lá).
      fontFamily: {
        sans: ['var(--sif-font-sans)'],
        heading: ['var(--sif-font-heading)'],
      },
      // Paleta oficial (use "bg-sif-green", "text-sif-ink"...)
      colors: {
        sif: {
          // valores em src/index.css (":root"); a página EMBRAPII troca para azul (.theme-azul)
          green: 'rgb(var(--sif-c-green) / <alpha-value>)', // verde principal (#007a3d)
          deep: 'rgb(var(--sif-c-deep) / <alpha-value>)',   // verde escuro, degradês (#1B5E20)
          dark: 'rgb(var(--sif-c-dark) / <alpha-value>)',   // fundo verde escuro, blocos/chamadas (#0b3320)
          night: 'rgb(var(--sif-c-night) / <alpha-value>)', // véu quase preto sobre fotos (#06190f)
          leaf: 'rgb(var(--sif-c-leaf) / <alpha-value>)',   // verde-folha, destaques (#7FBA00)
          lime: 'rgb(var(--sif-c-lime) / <alpha-value>)',   // etiqueta sobre fundo escuro (#b5e05c)
          ink: '#1f2937',   // texto principal
          bg: '#f6f8f7',    // fundo da página
        },
      },
      // Cantos padrão dos cards e painéis
      borderRadius: {
        card: '28px',
        panel: '40px',
      },
      boxShadow: {
        card: 'var(--sif-shadow-card)',
        'card-hover': 'var(--sif-shadow-card-hover)',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
