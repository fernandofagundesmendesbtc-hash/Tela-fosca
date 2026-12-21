import { Smartphone, Layers, Sun, Film } from 'lucide-react';

export function GuideView() {
  const tips = [
    {
      number: '01',
      icon: Smartphone,
      title: 'Ative o modo Tela Cheia por aplicativo no Moto G20',
      body: 'O Android 11 permite forçar jogos e aplicativos a ocuparem toda a tela 20:9 (inclusive perto do entalhe em gota). Vá em Configurações → Tela → Tela cheia (ou Avançado → Exibição em tela cheia) e ative para os apps que exibem barra preta grossa.',
    },
    {
      number: '02',
      icon: Film,
      title: 'Use o zoom suave em apps de vídeo',
      body: 'No YouTube, faça o gesto de pinça para fora durante o vídeo para preencher a tela. No VLC e no MX Player, toque no botão de proporção (ícone de tela no canto) e alterne entre “Ajustar”, “Preencher” ou corte leve de 10–15% para reduzir as laterais.',
    },
    {
      number: '03',
      icon: Sun,
      title: 'Por que cores foscas são mais confortáveis no IPS LCD',
      body: 'O Moto G20 usa tela IPS LCD (onde a luz de fundo fica acesa mesmo em áreas #000000). Um grafite fosco (#26282B) ou carvão quente (#2C2825) com leve granulação suaviza a transição entre imagem e borda, disfarça o vazamento de luz e cansa menos a vista à noite.',
    },
    {
      number: '04',
      icon: Layers,
      title: 'Como usar a moldura PNG transparente em outros editores',
      body: 'Na aba “Fundo 20:9”, baixe uma moldura PNG (16:9 ou 4:3) com o centro transparente. Abra seu vídeo no CapCut, InShot ou VN, defina o projeto como 20:9 (ou 1600×720) e adicione o PNG em uma camada acima do vídeo. As barras pretas viram cor fosca imediatamente.',
    },
  ];

  return (
    <section className="flex flex-col gap-8 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#efece6] [text-wrap:balance]">
          Guia rápido para reduzir barras pretas no Moto G20
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-[#9b9da3] leading-relaxed max-w-2xl">
          Um navegador não consegue pintar por cima de outros aplicativos como YouTube ou jogos — o próprio Android bloqueia isso por segurança. Veja como resolver dentro do celular e onde usar este programa.
        </p>
      </div>

      {/* Honest technical note */}
      <div className="rounded-2xl bg-[#1c1e21] p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-[#efece6]">
          O que é possível fazer pelo navegador vs. pelo sistema Android
        </h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div>
            <p className="font-medium text-[#d89c63] text-xs mb-2">
              Funciona direto aqui no Tela Fosca
            </p>
            <ul className="space-y-2 text-[#9b9da3] text-[13px] leading-relaxed">
              <li>Trocar barras pretas de fotos, capturas e papéis de parede para 20:9.</li>
              <li>Assistir a vídeos da sua galeria no Player Fosco em tela cheia.</li>
              <li>Baixar molduras PNG transparentes para editores de vídeo.</li>
              <li>Gerar papéis de parede foscos puros na resolução exata 720 × 1600.</li>
            </ul>
          </div>
          <div>
            <p className="font-medium text-[#efece6] text-xs mb-2">
              Exige permissão nativa do Android
            </p>
            <ul className="space-y-2 text-[#9b9da3] text-[13px] leading-relaxed">
              <li>Cobrir barras pretas ao vivo dentro de apps fechados (Netflix, Free Fire, Instagram).</li>
              <li>Para isso, só é possível com um app Android nativo usando permissão de “Sobrepor a outros apps” ou ajustando o modo Tela Cheia do Moto G20.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Numbered practical tips */}
      <div className="flex flex-col divide-y divide-white/[0.08]">
        {tips.map((tip) => {
          const Icon = tip.icon;
          return (
            <article key={tip.number} className="py-6 first:pt-2 flex gap-4 sm:gap-5 items-start">
              <div className="w-10 h-10 rounded-xl bg-[#1c1e21] ring-1 ring-white/10 flex items-center justify-center shrink-0 text-[#d89c63]">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-base sm:text-lg font-semibold text-[#efece6] tracking-tight">
                  {tip.number}. {tip.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#9b9da3] leading-relaxed">
                  {tip.body}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {/* Moto G20 quick spec strip */}
      <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#9b9da3] font-mono tabular-nums">
        <span>Motorola Moto G20</span>
        <span>Tela 6,5" IPS LCD</span>
        <span>720 × 1600 px (20:9)</span>
        <span>Vídeo 16:9: 160px de barra lateral</span>
        <span>Conteúdo 4:3: 320px de barra lateral</span>
      </div>
    </section>
  );
}
