# PedalPDF

Leitor local de partituras e cifras em PDF, controlado por teclado, toque ou footswitch MIDI. MVP React + TypeScript strict + Vite, com PDF.js em worker, Zustand, Tailwind e Lucide. Nenhum PDF é enviado a servidor; não há login, backend, telemetria, CDN, SysEx ou saída MIDI.

## Iniciar

Requer Node **24.18.0** (`.nvmrc`; engines `>=24.13 <25`) e npm. Dependências exatas em `package-lock.json`.

```sh
nvm use
npm ci
npm run dev
```

Abra **http://127.0.0.1:5173** no Chrome/Edge desktop. O `.npmrc` usa cache dentro do projeto para evitar o cache global com permissões incorretas encontrado no ambiente de implementação. `postinstall` copia CMaps, fontes e WASM da mesma instalação PDF.js para `public/pdf-assets`; não é necessário Python para instalar, executar ou testar.

Abra `public/fixtures/pedalpdf-demo.pdf` no seletor **Abrir PDF local**. Ele possui três páginas originais. PDFs pessoais não pertencem ao repositório. Limite por arquivo: 100 MiB; PDF e senha ficam apenas na memória e precisam ser reabertos após recarga.

## Experimentar sem hardware

O perfil inicial **Ensaio • Simulador** associa mensagens **sintéticas**, sem relação com modelos de fabricante:

| Pad virtual | Mensagem padrão | Ação |
|---|---|---|
| A | PC5, canal 1 | Próxima página |
| B | PC6, canal 1 | Página anterior |
| C | PC7, canal 1 | Primeira página |
| D | PC8, canal 1 | Alternar modo palco |

O painel lateral rola independentemente no desktop. Em **Configurar mensagens**, escolha A/B/C/D, PC/CC/Note, canal (1–16), número e valores de pressão/soltura. Pressionar/soltar um pad CC ou Note emite os dois eventos; os botões separados permitem testar pressões sem release. PC emite um evento por pressão. Espere mais de 100 ms entre pressões do mesmo controle no perfil inicial.

Atalhos: ←/→ e PgUp/PgDn mudam página; espaço avança; Home/End vão aos limites; ↑/↓ rolam o documento ampliado; +/− alteram zoom. Campos e botões preservam seu teclado nativo. Learn suspende despacho até confirmar/cancelar. Esc cancela Learn e sai do palco. Palco CSS funciona por MIDI; **Tela cheia nativa** é separada e exige clique/gesto explícito. Não há Wake Lock neste MVP: ajuste suspensão de tela no sistema. Não se garante recepção com aba suspensa ou tela bloqueada.

## Conectar MIDI e aprender

1. Use cabo USB **de dados**. Confirme que o sistema operacional reconhece uma entrada MIDI. Feche editor/DAW se houver disputa da porta.
2. No Chrome/Edge, em localhost ou HTTPS, clique **Conectar MIDI**, conceda permissão e marque cada entrada que deseja ouvir. Nenhuma porta é escolhida automaticamente.
3. Veja os eventos no monitor. A presença da porta não comprova que footswitches transmitam mensagens.
4. Escolha a ação e **Aprender controle**. Pressione o pedal em até 15 s. Durante a captura e confirmação, ações MIDI ficam suspensas.
5. Confira HEX, canal, trigger e debounce. Confirme. Sobreposições exigem **Substituir conflito e confirmar**, removendo os mapeamentos conflitantes. **Editar** reabre a captura para reaprender o controle e ajustar seus parâmetros.
6. Renomeie/crie/exclua perfis; exporte backups JSON. Importações são validadas e criam um novo perfil. Perfis/seleção ativa sobrevivem à recarga via armazenamento local versionado. Se a quota ou armazenamento falhar, exporte o JSON; apagar dados do site remove os perfis.

IDs de portas podem mudar entre sessões. O app guarda fabricante/nome como pista e pede escolha explícita da nova porta nos mapeamentos órfãos; não associa automaticamente nomes ambíguos. Após recarga, autorize/conecte e selecione novamente as entradas. Hotplug preserva seleção durante a sessão e reinicia estado de triggers, removendo handlers antigos.

Triggers: `any` aceita todo evento elegível; `exact` exige valor exato (para PC, número do programa); `rising` dispara na transição baixo→alto; `falling` em alto→baixo; `toggle` em cada mudança de lado do limiar. Estado inicial é baixo, portanto primeiro alto dispara em rising/toggle. Falling exige alto anterior. Debounce é por mapeamento, 0–500 ms, padrão 100 ms, e não elimina PC repetido permanentemente. CC rising requer release para rearmar; use exact/any se houver somente pressão. Note On com velocity 0 vira Note Off; Note On aprendido ignora Note Off. Canais internos são 0–15, UI 1–16. Tipos não suportados e mensagens inválidas não entram no matcher.

Monitor: buffer de até 500 eventos normalizados, timestamp monotônico em segundos desde início da página, HEX e filtros por porta/canal/tipo. Pausar suspende somente o registro; ações e Learn seguem funcionando. JSON/CSV exportam o filtro atual, com canal humano 1–16 em CSV e canal interno 0–15 em JSON. Copiar depende de Clipboard API; use exportação se bloqueada.

## Compatibilidade e troubleshooting

- Alvo: Chrome/Edge desktop em Windows, macOS e Linux. Firefox exige validação separada; Safari/iOS não têm suporte Web MIDI nativo geral. O leitor, teclado e simulador continuam úteis sem MIDI.
- BLE só funciona se o sistema expuser uma porta MIDI ao navegador; pareamento e drivers são externos. PWA não amplia permissões ou capacidades MIDI.
- **Permissão negada:** autorize MIDI nas configurações do site e reconecte. **API ausente:** use Chrome/Edge e localhost/HTTPS. **Porta sem eventos:** revise modo do controlador, cabo, drivers e conflitos com editor; não presuma protocolo nem códigos.
- PDFs inválidos, protegidos ou grandes mostram erro/solicitação de senha. A fixture `protected.pdf` usa senha **palco**. É apenas um arquivo de teste.
- Canvas não oferece seleção nem leitura acessível do texto PDF neste MVP; os controles têm rótulos/foco. PDFs grandes, fontes complexas e PDFs digitalizados ainda precisam de testes representativos.

**A validação física completa permanece pendente.** Na verificação parcial da Cube Baby em 01/12/2026, a entrada USB2.0 Device / SmartlinkTechnology abriu no CoreMIDI, mas nenhuma mensagem PC/CC/Note foi observada durante 45 s com pressões confirmadas pelo usuário; modo/firmware ainda não foram informados. Uma segunda captura bruta passiva, incluindo SysEx e autorizada separadamente, também recebeu 0 pacotes/0 bytes em 45 s; a evidência está na matriz. Isso não confirma compatibilidade dos botões e não adiciona SysEx ao aplicativo. No diagnóstico ativo posterior, a Cube Baby respondeu à identidade e a 44 leituras documentadas do banco armazenado; o conteúdo permaneceu igual durante as pressões, sem revelar o botão/preset ativo. Essas consultas não foram integradas ao MVP. Na Blackbox, a atualização UltraRig relatada pelo usuário fez aparecer uma fonte CoreMIDI Black Box UltraRig / Jieli Technology e a interface USB MIDI 5; a entrada abriu com sucesso, mas a captura passiva de 45 s recebeu 0 pacotes/0 bytes com pressões confirmadas. A transmissão dos footswitches permanece não confirmada no modo testado. MK-300 e Chocolate ainda não foram testados. Veja [matriz e procedimento](docs/hardware/TEST-MATRIX.md). Não existe código específico de fabricante ou alegação de compatibilidade física.

## Verificações

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright sobe o Vite em 127.0.0.1:5173. O ambiente de execução precisa permitir portas locais e processo de navegador. Não requer hardware: injeta mensagens via `SimulatorAdapter` (mesmo contrato InputAdapter) e uma Web MIDI API falsa apenas no contexto E2E. A aplicação roda em React StrictMode. Os testes não certificam hardware. Capturas ficam em `/private/tmp` no macOS; `test-results` é ignorado. Ver [resultados reais e decisões](docs/IMPLEMENTATION.md).

`npm run fixture` recria a demo original sem dependências adicionais. Fixtures extras já estão incluídas; regeneração opcional: instalar `pypdf==6.21.4` em ambiente Python isolado e executar `scripts/create-extra-fixtures.py`.

## Arquitetura e build estático

- `src/domain`: parser, triggers/debounce, conflitos e ações puros.
- `src/application/MidiController.ts`: Learn, despacho, monitor, perfis e lifecycle.
- `src/infrastructure/midi`: WebMidiAdapter e SimulatorAdapter substituíveis por contrato.
- `src/infrastructure/pdf/PdfJsEngine.ts`: PDF.js, worker Vite, generation token e canvas temporário por render. Resultado obsoleto não é copiado para canvas visível; cancelamento, DPR ≤2, orçamento de 16 milhões de pixels por canvas, cleanup e destruição do documento ao trocar arquivo.
- `src/infrastructure/storage`: schema JSON v1 e validação explícita. localStorage é suficiente para perfis pequenos; IndexedDB/Dexie fica para biblioteca P2.
- `src/features`: leitor e ferramentas MIDI; `src/app/store.ts`: estado serializável Zustand, sem portas/documentos de hardware.

`npm run build` gera `dist`; `npm run preview` serve localmente. Para hospedagem futura, servir **todos** os assets de `dist` via HTTPS, com MIME JavaScript para `.mjs` e WASM correto. O worker acompanha a mesma versão PDF.js. Não foi feito deploy remoto. PDF.js 6.5 removeu a opção `isEvalSupported` da API tipada; não é passada uma opção obsoleta. Este leitor somente renderiza canvas, não cria sandbox de scripting nem executa ações/links do PDF.

## Backlog após P1

P2: biblioteca Blob/IndexedDB com Dexie, setlists, marcadores, cache de no máximo três páginas, duas páginas/virtualização, camada textual acessível, recuperação de leitura, backup e PWA offline com atualização fora do palco. P3: rolagem automática, expressão/long press apenas com eventos verificáveis, telas duplas e protocolos específicos após captura reproduzível e consentimento. Saída MIDI/bridge ficam fora deste MVP.
