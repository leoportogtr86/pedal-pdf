# Implementação do PedalPDF

Fonte de verdade: `PedalPDF-ESPECIFICACAO.md`, lida integralmente antes de edições.

## Inspeção
- Diretório inicial: apenas especificação; sem Git e sem AGENTS.md aplicável.
- Runtime: Node 24.18.0, npm 11.16.0. Não houve reset ou remoção de arquivos existentes.

## Sequência
1. Base React/TypeScript strict/Vite, dependências com lockfile e scripts.
2. P0: PDF próprio de três páginas, worker real, monitor e simulador; verificação no navegador.
3. Domínio puro: parser, matcher/estado de triggers, debounce e ações; testes antes da integração.
4. Adaptadores Web MIDI/simulador, lifecycle e hotplug.
5. Motor PDF com cancelamento/token, controles, teclado e palco.
6. Learn, conflitos, perfis versionados persistentes e monitor limitado.
7. Integração responsiva/acessível; testes unitários, lint, tipos, build e E2E.
8. README, matriz física pendente e backlog P2/P3.

## Políticas
- Rising começa no estado baixo; primeiro valor alto dispara. Falling começa baixo e exige alto anterior. Toggle dispara em mudanças de lado do limiar, incluindo primeiro alto; não compara cada variação analógica.
- Estado de trigger atualizado mesmo durante debounce; debounce por mapping, relógio monotônico. PC repetido permanece válido.
- Perfis usam armazenamento local versionado; biblioteca/Blobs e Dexie ficam para P2.
- Nenhum código de fabricante, saída MIDI, SysEx, upload, CDN ou telemetria.
- Browser plugin/skill não disponível; validação de navegador usa Playwright conforme fallback da skill frontend-testing-debugging.

## Resultados
P0 e P1 de software implementados e verificados em 01/12/2026. P2/P3 não implementados. Validação física completa permanece pendente e não é substituída pelos testes sintéticos. Uma verificação parcial posterior da Cube Baby está registrada na matriz de hardware.

### Ambiente e dependências

macOS 27.3 arm64, Apple M5 (informação via Node os.cpus), Node 24.18.0, npm 11.16.0. Chromium for Testing 159.0.8154.6, Playwright 1.65.2. UI verificada em 1280×720, mobile 390×844; smoke estático em 1440×900.

Versões obtidas do npm e fixadas: React/ReactDOM 19.3.1; TypeScript 6.0.3; Vite 8.4.0; PDF.js 6.5.438; Zustand 5.1.0; Tailwind 4.3.5; Lucide 1.85.0; Vitest 5.1.2; ESLint 10.16.0. Engines instaladas de Vite (`^20.19 || >=22.12`), PDF.js (`>=22.13 || >=24`), Vitest (`^22.12 || ^24 || >=26`) e ESLint incluem o Node usado. `npm ci` concluiu sem vulnerabilidades reportadas na auditoria daquela execução. Nenhuma dependência de backend/SSR/Electron.

### Comandos e resultados finais

| Comando / verificação | Resultado observado |
|---|---|
| `git status --short` antes/depois | Diretório sem `.git`; não houve commit, reset ou push |
| `node --version`, `npm --version` | v24.18.0 / 11.16.0 |
| `npm view … version engines` e inspeção de package-lock | Versões reais e engines compatíveis; lockfile criado |
| `npm install … --save-exact` | Dependências instaladas; cache temporário para contornar EACCES global |
| `npm ci` | Passou; postinstall copiou assets PDF locais da mesma versão |
| `npm run dev` | Vite pronto; localhost exige execução fora do sandbox restrito. Sessão adicional em 5174 porque 5173 estava ocupado |
| `npm run lint` | Passou, zero erros/avisos finais |
| `npm run typecheck` | Passou, TypeScript strict |
| `npm test` | **34 testes passaram**, três arquivos |
| `npm run build` | Passou; bundle principal ~708,51 kB (216,76 kB gzip), worker ~1.271,91 kB; aviso de chunk >500 kB permanece |
| `npx playwright install chromium` | Chromium baixado para cache local de ferramentas |
| `npm run test:e2e` | **9 testes passaram**, última rodada 11,7 s |
| `npm run preview -- --port 4173 --strictPort` + Playwright via Node | Smoke estático passou: worker `/assets/pdf.worker.min-CIqJB0yW.mjs`, fullscreen real por clique, palco/Esc/navegação; zero requests externos e zero erros/avisos de console no fluxo |
| Testes físicos | Matriz completa **PENDENTE**; Cube Baby parcialmente verificada em 01/12: porta aberta, sem PC/CC/Note observados em 45 s. Demais modelos não testados |

O npm 11 informou script opcional de `fsevents` ainda sem aprovação em sua política de allow-scripts; não se alterou essa política. Instalação, servidor, build e testes funcionaram nesse estado.

### Evidências de comportamento

- Spike P0 próprio executado antes da integração: três páginas, PC sintético e worker separado confirmado por `page.workers()`. Sem fake worker. A UI do spike foi evoluída para o leitor final.
- Parser cobre PC de dois bytes, Note On/Off, velocity zero, CC, canais, bytes inválidos e mensagens ignoradas. Matcher cobre endereço, any/exact/rising/falling/toggle, debounce independente e PC repetido. Ações fazem clamp de páginas e zoom.
- Testes de lifecycle verificam seleção explícita, hotplug, handlers únicos, stop/start, autorização assíncrona obsoleta e recusa. React StrictMode está habilitado no app testado. E2E também injeta uma API MIDI falsa, sem hardware.
- Learn bloqueia despacho MIDI durante captura/confirmação, tem timeout de 15 s testado com relógio virtual, cancelamento, resolução explícita de conflitos e persistência após recarga. Teclado e botões de ações também respeitam Learn; Esc permite cancelamento.
- Monitor circular real de 500 posições, pausa somente do registro, limpeza, filtros e exportação. Snapshot cronológico descarta eventos mais antigos. Perfis schema v1 têm validação de faixas, IDs, versão e sobreposição de canais; quota e dados corrompidos têm mensagens.
- E2E cobre navegação por clique/teclado/PC repetido, CC rising e rearmamento, Note On/Off com uma ação, Learn/conflito/recarga, zoom, rotação, palco, permissão negada, JSON inválido, uma página, PDF inválido, senha errada/cancelada/correta e troca rápida de documentos.
- Canvas temporário por render e generation token impedem commit obsoleto; a página visível é ocultada durante nova renderização. Cancelamento, cleanup e destruição de loading task liberam recursos. Sem prefetch/cache de páginas ou biblioteca P2.
- Desktop e mobile inspecionados em screenshots; ajustada a altura da tela vazia para que Abrir PDF permaneça visível em 720 px. Controles têm rótulos, foco visível e formulário de senha contém navegação de foco. O simulador preserva configurações ao ocultar painel/entrar no palco.

### Medições reais e limites

- `npx vitest run src/tests/benchmark.test.ts --reporter=verbose`: parser → monitor/matcher → ação, **p95 0,022375 ms**, 9.000 amostras após 1.000 warmup, Node 24.18.0 / Apple M5 / darwin arm64. Inclui cópia do snapshot do monitor cheio; não inclui navegador/React, fila de hardware, USB/BLE ou PDF. Fica abaixo do alvo lógico de 50 ms apenas nesse microbenchmark de referência.
- E2E `troca rápida de documentos e medição de renderização isolada`: getPage → commit do canvas, **p95 32,4 ms**, 12 amostras, Chromium em 1280×720, fixture de três páginas / **1.573 bytes**. Intervalo medido dentro do motor, separado do despacho e da automação. Amostra pequena em PDF simples; não caracteriza partituras grandes ou digitalizações.
- Capturas locais (não versionadas): `/private/tmp/pedalpdf-desktop.png`, `/private/tmp/pedalpdf-mobile.png`, `/private/tmp/pedalpdf-mobile-pdf.png`, `/private/tmp/pedalpdf-stage.png`.

### Problemas encontrados e corrigidos

1. Cache global npm gerou EACCES. Usado cache temporário na instalação e `.npmrc` com `.cache/npm` para uso normal; não houve chown/sudo no diretório do usuário.
2. Sandbox bloqueou bind localhost (`listen EPERM 127.0.0.1:5173`). Servidor e testes passaram com execução local autorizada fora desse isolamento. Não é falha da aplicação.
3. Chromium inicialmente ausente no cache Playwright. Instalado pelo comando oficial, então E2E executado.
4. Typecheck inicial identificou diferenças reais de PDF.js 6: sem `isEvalSupported` tipado e destruição via loading task. Código adaptado à versão instalada; não se força cast para opção obsoleta.
5. Primeiro lint percorreu assets JS gerados do fornecedor. Esses assets são copiados via postinstall e foram excluídos do lint e Git; código autoral passa no lint. O único caso permitido de estado síncrono em effect é documentado no lifecycle externo de abertura PDF.
6. Primeiro E2E CC falhou no locator do seletor Mensagem. Adicionado aria-label explícito; fluxo completo passou nas rodadas seguintes.
7. Smoke fullscreen inicial fez asserção antes da resolução assíncrona da API. Corrigida a espera com `expect.poll`; fullscreen passou. Captura do palco feita após estabilização do layout.

### Pendências e próximos passos

Prioridade: executar a matriz física e testar PDFs representativos/grandes, Chrome/Edge reais nos SOs-alvo e Firefox/Safari/iOS separadamente. Nenhum teste sintético equivale a certificação de transmissão de um modelo de pedal. Logs reais devem determinar o trigger e qualquer investigação futura de protocolo.

Backlog P2: Dexie/IndexedDB para biblioteca de Blobs, setlists, backup, marcadores, camada textual acessível, cache de até três páginas, duas páginas/virtualização, recuperação de leitura e PWA offline com atualização controlada. P3: rolagem automática, expressão, long press quando houver eventos verificáveis, telas duplas e protocolos específicos após captura verificável. Wake Lock é opcional e não foi incluído. Bundle PDF.js pode ser separado/lazy-loaded posteriormente; o aviso de tamanho não foi ocultado.

Sem deploy remoto, saída MIDI ou push. A especificação original foi preservada.


## Diagnóstico físico posterior — captura bruta autorizada

Em 01/12/2026, 18:21:38–18:22:23 -03, o usuário autorizou e confirmou pressões durante uma escuta passiva externa ao app, incluindo SysEx. A fonte CoreMIDI SmartlinkTechnology / USB2.0 Device abriu com sucesso; **0 pacotes/0 bytes** recebidos durante 45 s, sem truncamento. Nenhuma saída, polling ou comando foi enviado. Ver [matriz atualizada](hardware/TEST-MATRIX.md) e [log original](hardware/captures/cubebaby-2026-12-01-passive-raw.jsonl). A conclusão continua limitada ao modo testado; não há evento para aprender. App e testes automatizados não foram alterados nesta etapa; não se repetiram testes de código para uma atualização apenas de evidências/documentação.


## Diagnóstico posterior — consultas somente de leitura

Usuário autorizou testar consultas de estado. Foram revisados o commit upstream `5dc17c7e4edb48a027c1bbfbeb994cb0e4564d97` e capturas/codec já existentes no projeto vizinho Cube Baby Studio, sem modificar esse projeto. Em diagnóstico Swift temporário, apenas identidade e leitura capturada de memória 5/endereço 0/48 bytes foram permitidas. A unidade respondeu **SINCO-CubeBaby**; 44 leituras do banco (1 inicial + 43 comparações) retornaram o mesmo conteúdo durante as pressões confirmadas pelo usuário. Zero timeout ou escrita. A auditoria offline conferiu 45 TX e 45 respostas decodificadas. O perfil não fornece consulta comprovada do preset ativo; não se consultaram endereços presumidos. Esse banco não serve como sinal de footswitch neste teste. Logs e detalhes na [matriz](hardware/TEST-MATRIX.md). Nenhuma alteração no código do MVP nem execução de testes automatizados nesta etapa documental/hardware.


Após o usuário informar alternância live/preset, repetida escuta passiva bruta por 45 s (18:32:10–18:32:55 -03), com pressões confirmadas pelo usuário: novamente 0 pacotes/0 bytes, sem truncamento ou transmissão. Usuário confirmou posteriormente modo **live**. Evidência em [log após alternância](hardware/captures/cubebaby-2026-12-01-after-mode-switch.jsonl). Sem alteração no código do app.
