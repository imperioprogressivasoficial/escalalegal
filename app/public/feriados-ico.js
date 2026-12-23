// Ilustrações dos feriados (desenho próprio, SVG 32x32 colorido): Natal com a árvore, Ano Novo com fogos, Carnaval com a máscara...
// icoFer(nome) devolve o <svg>; usado no Início, na tela Feriados, no aviso, no quadro do mês e na agenda.
(function () {
  const S = (corpo, fundo) => `<svg class="fer-svg" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="16" fill="${fundo}"/>${corpo}</svg>`;
  const ART = {
    natal: S(`<path d="M16 5 9.5 14h3L8 21h4.5L7 27h18l-5.5-6H24l-4.5-7h3z" fill="#1d8a3a"/><path d="M14.5 27h3v2.5h-3z" fill="#8a5a2b"/>
      <path d="m16 2.6.9 1.9 2 .2-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.2z" fill="#ffcd07"/><circle cx="13" cy="17.5" r="1.2" fill="#e5322d"/><circle cx="19" cy="20.5" r="1.2" fill="#ffcd07"/><circle cx="15.5" cy="23.5" r="1.2" fill="#e5322d"/><circle cx="17.5" cy="12.5" r="1" fill="#ffcd07"/>`, '#e3f3e6'),
    anonovo: S(`<g stroke-width="1.8" stroke-linecap="round"><path d="M12 13V6M12 13l-5-4M12 13l5-4M12 13H5M12 13h7M12 13l-5 5M12 13l5 5" stroke="#ffb800"/>
      <path d="M22 23v-4M22 23l-3-2.5M22 23l3-2.5M22 23h-4M22 23h4M22 23l-3 3M22 23l3 3" stroke="#1351b4"/></g><circle cx="12" cy="13" r="1.6" fill="#e5322d"/><circle cx="22" cy="23" r="1.2" fill="#e5322d"/>`, '#fff4cc'),
    carnaval: S(`<path d="M5 13c3-2 7.5-2 11 0 3.5-2 8-2 11 0-.3 5-3.3 8-7 8-1.8 0-3-1.2-4-2.6-1 1.4-2.2 2.6-4 2.6-3.7 0-6.7-3-7-8z" fill="#8e44c9"/>
      <ellipse cx="10.5" cy="15.5" rx="2.4" ry="1.6" fill="#fff"/><ellipse cx="21.5" cy="15.5" rx="2.4" ry="1.6" fill="#fff"/><path d="M27 13c1.5-3 1.5-6 0-8M25 12c2-3 2.5-5.5 1.8-8" stroke="#ffcd07" stroke-width="1.6" fill="none" stroke-linecap="round"/>`, '#f2e6fb'),
    santa: S(`<path d="M14.6 5h2.8v6h5.6v2.8h-5.6V27h-2.8V13.8H9V11h5.6z" fill="#7a4a1f"/><path d="M5 27c3-3 7-4 11-4s8 1 11 4z" fill="#b98b52"/>`, '#f5ece0'),
    tiradentes: S(`<path d="M9 7h13a2 2 0 0 1 2 2v14a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V9a2 2 0 0 1 2-2z" fill="#f2d9a5"/><path d="M7 9h-.5A1.5 1.5 0 0 0 5 10.5V12h2M24 23a3 3 0 0 0 3 3" stroke="#b98b52" stroke-width="1.5" fill="none"/>
      <path d="M11 12h9M11 15.5h9M11 19h6" stroke="#9c6b2e" stroke-width="1.5" stroke-linecap="round"/><path d="m22 4 4 4-6 6-2 .5.5-2z" fill="#1351b4"/>`, '#fbf1dc'),
    trabalho: S(`<path d="M6 21a10 10 0 0 1 20 0z" fill="#ffcd07"/><path d="M14 11.2V8.5h4v2.7" fill="#ffcd07" stroke="#c99a00" stroke-width="1.2"/><path d="M4.5 21h23v3h-23z" fill="#e0a800"/><path d="M16 11v10" stroke="#e0a800" stroke-width="1.4"/>`, '#fff4cc'),
    aparecida: S(`<path d="M16 7c3 0 5 3 5 6.5V26H11V13.5C11 10 13 7 16 7z" fill="#1351b4"/><circle cx="16" cy="12.2" r="2.3" fill="#f2d2b0"/>
      <path d="M12.5 7.5 13.5 4l2.5 2 2.5-2 1 3.5z" fill="#ffcd07"/><path d="M11 26h10" stroke="#0b2d6b" stroke-width="1.5"/>`, '#e4edfb'),
    finados: S(`<path d="M12.5 14h7v13h-7z" fill="#f4f1ea" stroke="#c7c0b0" stroke-width="1"/><path d="M16 4.5c2 2.6 2.6 4.4 2.6 5.6a2.6 2.6 0 0 1-5.2 0c0-1.2.6-3 2.6-5.6z" fill="#ffb800"/><path d="M16 9c.8 1 1 1.6 1 2.1a1 1 0 0 1-2 0c0-.5.2-1.1 1-2.1z" fill="#fff4cc"/><path d="M16 12.7V14" stroke="#555" stroke-width="1.2"/><path d="M9 27h14" stroke="#9a9384" stroke-width="2" stroke-linecap="round"/>`, '#ece9f3'),
    proclamacao: S(`<path d="M5 12 16 5l11 7z" fill="#1351b4"/><path d="M7 13h18v2H7zM6 25h20v2.5H6z" fill="#0b2d6b"/><path d="M8.5 16h2.5v8H8.5zM13 16h2.5v8H13zM16.5 16H19v8h-2.5zM21 16h2.5v8H21z" fill="#5a86d6"/>`, '#e4edfb'),
    consciencia: S(`<path d="M11 27V17.5c0-1.2-1-2-1-3.6 0-1.2.8-2.1 2-2.1V9.3a1.6 1.6 0 0 1 3.2 0V8.4a1.6 1.6 0 0 1 3.2 0V9a1.6 1.6 0 0 1 3.2 0v2a1.6 1.6 0 0 1 3.1.5V17c0 3-2 4.5-2 6V27z" fill="#6b3d1e"/><path d="M15.2 12.4v2.2M18.4 12v2.6M21.6 12.4v2.2" stroke="#4a2914" stroke-width="1.1" stroke-linecap="round"/>`, '#f6e8da'),
    corpus: S(`<circle cx="16" cy="11" r="5.6" fill="#ffe27a" stroke="#e0a800" stroke-width="1.2"/><path d="M16 7.5v7M12.5 11h7" stroke="#c99a00" stroke-width="1.3"/><path d="M11 17h10l-2.5 5h-5zM14.8 22h2.4v3h-2.4zM11.5 26.5h9" fill="#e0a800" stroke="#c99a00" stroke-width="1.3" stroke-linecap="round"/>`, '#fff4cc'),
    saojoao: S(`<path d="M9 26 23 20M9 20l14 6" stroke="#8a5a2b" stroke-width="2.4" stroke-linecap="round"/><path d="M16 21c-4 0-6-2.6-6-5.5 0-2.4 1.6-3.6 2.4-5.8.8 1.6 1.6 2 2.2 1.8C14 8.8 15.4 6.4 17.6 5c-.4 2.6.8 4 2 5 1.4 1.2 2.4 2.8 2.4 5.2 0 3.2-2 5.8-6 5.8z" fill="#ff7a1a"/><path d="M16 20c-1.8 0-3-1.2-3-2.8 0-1.6 1.2-2.4 1.8-3.6.6 1 1.2 1.1 1.6.8.1-1.4.6-2.4 1.6-3.2-.2 1.6.4 2.4 1 3 .6.6 1 1.4 1 2.6 0 2-1.4 3.2-4 3.2z" fill="#ffcd07"/>`, '#ffe9d9'),
    saojorge: S(`<path d="M16 5c4 1.5 7 2 9 2v8c0 6-4 9.5-9 11-5-1.5-9-5-9-11V7c2 0 5-.5 9-2z" fill="#c62828"/><path d="M16 9v13M11 14h10" stroke="#fff" stroke-width="2.4"/>`, '#fbe3e3'),
    independencia: S(`<rect x="5" y="8" width="22" height="16" rx="2" fill="#1d8a3a"/><path d="M16 10.2 25 16l-9 5.8L7 16z" fill="#ffcd07"/><circle cx="16" cy="16" r="3.6" fill="#1351b4"/><path d="M12.6 15.3c2.2-.6 4.6-.4 6.8.6" stroke="#fff" stroke-width=".9" fill="none"/>`, '#e3f3e6'),
    local: S(`<path d="M16 27s-8-7.4-8-13.2a8 8 0 0 1 16 0C24 19.6 16 27 16 27z" fill="#e5322d"/><circle cx="16" cy="13.8" r="3.2" fill="#fff"/>`, '#fbe3e3'),
    maes: S(`<path d="M16 26s-9-5.6-9-11.6A4.6 4.6 0 0 1 16 12a4.6 4.6 0 0 1 9 2.4C25 20.4 16 26 16 26z" fill="#e5487a"/><path d="M16 12c0-3 1.4-5.4 3.6-6.6" stroke="#1d8a3a" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M19.4 5.6c1.6-.6 3-.2 3.8.8-1.4.8-2.8.8-3.8-.8z" fill="#1d8a3a"/>`, '#fde4ec'),
    namorados: S(`<path d="M12.5 22s-6.5-4-6.5-8.4a3.3 3.3 0 0 1 6.5-1 3.3 3.3 0 0 1 6.5 1c0 4.4-6.5 8.4-6.5 8.4z" fill="#e5322d"/><path d="M20 27s-5-3.1-5-6.5a2.6 2.6 0 0 1 5-.8 2.6 2.6 0 0 1 5 .8c0 3.4-5 6.5-5 6.5z" fill="#ff8a9a"/>`, '#fde4e4'),
    pais: S(`<path d="M12 6h8l-1.6 3.4H13.6z" fill="#0b2d6b"/><path d="M13.6 9.4h4.8L21 22l-5 5-5-5z" fill="#1351b4"/><path d="M14.4 13.5 19 18M13.4 18l5 4.4" stroke="#8db7ff" stroke-width="1.2"/>`, '#e4edfb'),
    blackfriday: S(`<path d="M6 15.5V7.5A1.5 1.5 0 0 1 7.5 6h8l10.4 10.4a1.6 1.6 0 0 1 0 2.2l-7.3 7.3a1.6 1.6 0 0 1-2.2 0z" fill="#1b1b1b"/><circle cx="10.6" cy="10.6" r="1.9" fill="#ffcd07"/><path d="m13.8 19.8 6-6" stroke="#ffcd07" stroke-width="1.8" stroke-linecap="round"/>`, '#ececec'),
    consumidor: S(`<path d="M8 12h16l-1.4 14H9.4z" fill="#168821"/><path d="M12 12V9.6a4 4 0 0 1 8 0V12" stroke="#0f5c17" stroke-width="1.8" fill="none"/><path d="m12.6 18.6 2.4 2.4 4.4-4.6" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, '#e3f5e1'),
    padrao: S(`<path d="M9 5v23" stroke="#0b2d6b" stroke-width="2" stroke-linecap="round"/><path d="M10 6h14l-3 5 3 5H10z" fill="#1351b4"/><path d="m16.5 8.4.7 1.5 1.6.2-1.2 1.1.3 1.6-1.4-.8-1.4.8.3-1.6-1.2-1.1 1.6-.2z" fill="#ffcd07"/>`, '#e4edfb'),
  };
  const REG = [[/natal/i, 'natal'], [/confraterniza|ano novo|réveillon/i, 'anonovo'], [/carnaval|cinzas/i, 'carnaval'], [/sexta-feira santa|paix/i, 'santa'],
    [/tiradentes/i, 'tiradentes'], [/trabalho/i, 'trabalho'], [/aparecida/i, 'aparecida'], [/finados/i, 'finados'], [/proclama/i, 'proclamacao'],
    [/consci/i, 'consciencia'], [/corpus/i, 'corpus'], [/s[ãa]o jo[ãa]o/i, 'saojoao'], [/s[ãa]o jorge/i, 'saojorge'], [/independ/i, 'independencia'],
    [/municipal|cidade|padroeir|anivers/i, 'local'], [/m[ãa]es/i, 'maes'], [/namorados/i, 'namorados'], [/pais\b/i, 'pais'], [/black friday/i, 'blackfriday'], [/consumidor/i, 'consumidor']];
  window.icoFer = nome => ART[(REG.find(([r]) => r.test(nome || '')) || [0, 'padrao'])[1]];
})();
