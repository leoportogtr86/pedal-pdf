# Matriz de validação física

**A validação física completa permanece PENDENTE.** Há uma verificação parcial da Cube Baby registrada abaixo. Porta enumerada não prova transmissão de presses. Mensagens sintéticas do simulador não são mapas de fabricantes.

| Modelo / revisão | Firmware | SO / navegador / versão | Transporte | Porta (nome, fabricante, ID) | Bytes HEX / canal / tipo | Modo e botão | Repetição / release / hold | Efeito no timbre | Resultado |
|---|---|---|---|---|---|---|---|---|---|
| Cube Baby (identificação pelo usuário) / revisão não informada | Não informado | macOS 27.3; navegador/versão não registrados | USB | SmartlinkTechnology / USB2.0 Device / ID Web MIDI [ID local omitido] (relato do usuário) | Nenhum PC/CC/Note na primeira escuta; segunda captura bruta com SysEx: 0 pacotes/0 bytes em 45 s | A/B/C; modo não informado | Usuário confirmou pressões; protocolo de 10×/release/hold ainda pendente | Não informado | **PARCIAL — porta confirmada; transmissão de controles não confirmada no modo testado** |
| Blackbox (relato); USB Black Box UltraRig | Atualização UltraRig relatada; versão não informada | macOS 27.3; CoreMIDI | USB | Jieli Technology / Black Box UltraRig; uma fonte após atualização | 0 pacotes / 0 bytes em 45 s de captura bruta passiva | Pressões confirmadas; sequência exata não registrada | Pendente | Não observado | **PARCIAL — entrada MIDI abre após atualização; transmissão dos footswitches não confirmada** |
| MK-300 / a registrar | A registrar | A registrar | USB dados / a confirmar | A capturar | A capturar | FS / modos a testar | 10× por botão, pendente | A observar | **PENDENTE** |
| Chocolate / Plus / a registrar | A registrar | A registrar | USB/BLE exposto pelo SO / a confirmar | A capturar | A capturar | A/B/C/D / a testar | 10× por botão, pendente | A observar | **PENDENTE** |

## Procedimento reproduzível

1. Registrar data, operador, modelo exato, revisão, firmware (sem atualizar/downgrade), SO, navegador e versões. Usar Chrome/Edge desktop em localhost/HTTPS, cabo de dados, dispositivo reconhecido no SO. Fechar editor oficial e DAW se houver disputa.
2. Conectar MIDI no PedalPDF, autorizar `{sysex:false}`, selecionar entrada e registrar nome/fabricante/ID/estado. Observar se existem eventos espontâneos sem polling. Não habilitar SysEx ou emitir comandos.
3. Abrir fixture original de três páginas. Limpar o monitor. Pressionar cada botão individualmente **10 vezes**, incluindo o mesmo PC consecutivo com intervalo maior que debounce. Registrar pressão, soltura, manter pressionado, alternar modos; capturar timestamp, HEX, tipo e canal. Exportar JSON/CSV por modo, sem PDFs pessoais.
4. Aprender próxima/anterior página. Confirmar triggers adequados aos bytes efetivamente recebidos. Testar 1→2→3 e 3→2→1 sem exceder limites. Note On/Off não deve avançar duas vezes; CC rising precisa rearmar no release; PC repetido deve funcionar.
5. Desconectar durante uso, verificar estado, reconectar e conferir uma ação por pressão (sem handlers duplicados). Recarregar e verificar perfil salvo; confirmar reassociação se IDs mudarem. Negar permissão e confirmar funcionamento do leitor por teclado.
6. Verificar modo palco CSS, Esc, zoom, rotação e fullscreen por clique. Observar se trocar preset/pressionar pedal altera timbre do instrumento. Não alterar firmware para contornar incompatibilidade.
7. Preencher resultados com evidências exportadas e identificação do ambiente. Sem evento espontâneo, usar **NÃO CONFIRMADO** ou **INCOMPATÍVEL NO MODO TESTADO**; não preencher “aprovado” apenas por listar porta. Protocolos proprietários exigem captura reproduzível e investigação futura, fora deste MVP.

## Registro por execução

```text
Data / operador:
Dispositivo / revisão / firmware:
SO / navegador / versão:
Transporte / cabo / drivers:
Porta / fabricante / ID:
Modo / botão:
Eventos pressão / soltura / hold (HEX, canal, valor, timestamp):
10 repetições do mesmo botão (contagem de eventos / ações):
Reconexão / duplicação:
Efeito no timbre:
Perfil / trigger / debounce:
Arquivos de evidência locais:
Resultado / limitações:
```

A pesquisa da especificação é indicativa, não uma certificação. O registro abaixo é evidência parcial e não aprova a matriz completa.


## Verificação parcial — Cube Baby — 01/12/2026

- Usuário informou conexão da Cube Baby e observou no PedalPDF: `SmartlinkTechnology USB2.0 Device`, conectada, ID `[ID local omitido]`. Relatou ausência de eventos ao apertar os botões.
- Enumeração nativa CoreMIDI, fora do sandbox: exatamente uma fonte, nome/displayName `USB2.0 Device`, fabricante `SmartlinkTechnology`. Não foi aberta saída MIDI.
- Foi criado um cliente/porta de entrada CoreMIDI temporário, conectado exclusivamente à fonte `USB2.0 Device`; `MIDIPortConnectSource` retornou **0 (sucesso)**.
- Janela de escuta passiva: **45 segundos**, concluída antes de 18:19 -03. Solicitado A três vezes e depois B/C, com soltura e intervalos de aproximadamente um segundo; usuário respondeu “JA” durante a janela. Não houve observação independente da quantidade ou do modo do pedal.
- Diagnóstico registrava somente mensagens de canal com status explícito Note On/Off, CC e PC. **Nenhuma mensagem elegível foi registrada.** SysEx não foi registrado/interpretado; não houve polling, emissão MIDI ou alteração de firmware. Tipos não suportados e running status não foram contabilizados: ausência de registro não prova ausência de todo tráfego possível.
- Saída do diagnóstico: `SOURCE USB2.0 Device CONNECT_STATUS 0`, `READY`, `DONE`; nenhuma linha `EVENT` entre esses marcadores. O primeiro inventário dentro do sandbox retornou zero fontes; foi descartado em favor da consulta fora do isolamento.
- Conclusão limitada: a porta de entrada está exposta pelo SO e abriu corretamente. A transmissão de PC/CC/Note pelos footswitches **não foi confirmada no modo testado**; MIDI Learn não tem evento elegível para aprender nesta captura. Não caracteriza defeito, nem incompatibilidade definitiva de todos os modos/revisões.
- Pendências: modelo/revisão/firmware, modo ativo, comportamento de LEDs/timbre, navegador/versão, capturas reproduzíveis de outros modos documentados e protocolo completo de 10 repetições/reconexão. Nenhum byte de fabricante foi presumido.


### Complemento da investigação

O usuário confirmou que LEDs/timbre mudam normalmente ao apertar A/B/C. Isso confirma resposta local dos botões, sem comprovar transmissão MIDI.

Consulta em 01/12/2026: o README do [core comunitário CubeControl](https://github.com/MrGariZack/cubecontrol) descreve codec SysEx e operações de sessão/leitura/escrita para edição. Não documenta, no README consultado, um modo de emissão espontânea PC/CC/Note dos footswitches. O [editor](https://github.com/MrGariZack/cubecontrol-app) usa esse core; controle de slots pelo computador não demonstra recepção de presses físicos. A página oficial indicada na especificação não expôs manual técnico no conteúdo acessível consultado. Não foi encontrada nesta consulta uma instrução verificável para habilitar emissão PC/CC/Note; isso não prova que nenhum firmware/modo a ofereça.

A captura passiva de SysEx foi autorizada explicitamente pelo usuário após o teste inicial e executada como diagnóstico externo ao MVP; resultado abaixo. O aplicativo permanece sem SysEx e sem emissão MIDI.


## Captura bruta passiva autorizada — Cube Baby — 01/12/2026

- Autorização: usuário respondeu “sim” ao pedido específico de captura passiva de SysEx, sem enviar comandos nem alterar o pedal. Essa exceção vale para o diagnóstico; não modifica os limites do MVP.
- Janela: **18:21:38–18:22:23 -03** (21:21:38–21:22:23 UTC), 45 segundos.
- Fonte exclusiva: `SmartlinkTechnology / USB2.0 Device`, conectada por CoreMIDI com status **0 (sucesso)**. Não foi criada porta de saída. Nenhuma consulta/polling, comando SysEx ou escrita foi transmitida.
- Captura: todos os bytes recebidos por callback MIDI 1.0, sem filtro de tipo; inclui fragmentos SysEx e dados com running status, caso cheguem. Registro JSONL bruto com timestamps; limite de 8 MiB, **não atingido**.
- Instrução: A três vezes, B três vezes, C três vezes, soltando e aguardando cerca de um segundo; pressão longa opcional ao final. Usuário respondeu “ja” durante a janela; não houve observação independente dos movimentos, contagem ou modo.
- Resultado: **0 pacotes, 0 bytes, truncated=false**. Assim, também não houve SysEx recebido nessa janela. Não foram inventados bytes, eventos ou mapeamentos.
- Evidência original: [captura JSONL](captures/cubebaby-2026-12-01-passive-raw.jsonl). Contém abertura, identificação da fonte e resumo final; não contém registros de pacote porque nenhum foi recebido.
- Limites: o resultado descreve o que CoreMIDI entregou nessa fonte e nesse modo. Não captura tráfego USB fora da porta MIDI; não prova que todos os modos/firmwares sejam silenciosos. Não houve teste positivo desta ferramenta nativa com outra fonte MIDI conhecida, nem investigação de consultas de estado. O navegador também não havia mostrado eventos no teste anterior.
- Conclusão: **transmissão espontânea dos footswitches não confirmada; sem eventos para MIDI Learn no modo testado**. A presença da porta MIDI e a resposta local dos LEDs/timbre não bastam para usar o pedal como controlador de páginas.
- Próxima investigação possível, ainda não executada: verificar documentalmente se existe consulta somente de leitura do estado ativo e se mudanças desse estado podem indicar alguma ação. Exige escopo/autorização próprios e não garante detectar pressões repetidas que não alterem estado.


## Consultas de leitura autorizadas — Cube Baby — 01/12/2026

Após a proposta de investigar consultas somente de leitura, o usuário pediu “testa”. Essa autorização ampliou o diagnóstico externo para as consultas abaixo, sem escrita de memória ou firmware. O app PedalPDF permanece sem SysEx e sem saída MIDI.

### Evidência de referência antes de enviar

- Upstream público: [requests.ts](https://github.com/MrGariZack/cubecontrol/blob/5dc17c7e4edb48a027c1bbfbeb994cb0e4564d97/packages/cube-baby-protocol/src/requests.ts), [client.ts](https://github.com/MrGariZack/cubecontrol/blob/5dc17c7e4edb48a027c1bbfbeb994cb0e4564d97/packages/cube-baby-api/src/client.ts) e captura `test/fixtures/captures/003-cubesuite-startup.jsonl`, commit **5dc17c7e4edb48a027c1bbfbeb994cb0e4564d97** (MIT). Identidade e ReadMemory, sequências 1 e 7.
- Referência local previamente existente, lida sem modificações: `../cubebaby-studio/docs/PROTOCOL.md`, `docs/HARDWARE.md`, codec, fixture upstream e `local/hardware-handshake.jsonl`. Esses arquivos já registravam identidade e leitura do mesmo modelo/nomes de endpoints. Não se presumiu que a unidade atual responderia.
- Allowlist exata de transmissão: identidade `F0 00 32 45 00 00 00 40 7F F7`; leitura de banco memória 5 / endereço 0 / tamanho 48 `F0 00 32 0D 41 00 00 40 02 00 00 00 00 00 06 00 00 4A 01 F7`. Bytes conferidos com a fixture e com o encoder existente; nenhum outro comando aceito pelo diagnóstico.
- A documentação auditada explicita que o banco contém A/B/C armazenados. Não há consulta comprovada de preset ativo nesse perfil. Endereços de escrita de RAM não foram transformados em leituras presumidas; nenhum endereço foi varrido.

### Execução e resultado

- CoreMIDI nativo fora do sandbox; exatamente uma fonte e um destino `SmartlinkTechnology / USB2.0 Device`, com entidade CoreMIDI correspondente. Seleção ambígua interromperia antes de enviar.
- A CLI binária existente no projeto vizinho estava desatualizada: `devices --json` retornou “acesso ao hardware não está implementado”, exit 64, sem emitir consultas. Em seu lugar, usado um diagnóstico Swift temporário com allowlist, timeout de 2 s, montagem de frames e validação de envelope/comprimento/checksum. Houve um aviso do compilador sobre comparação de um ponteiro não opcional com nil; mensagens pequenas cabiam na estrutura, e o retorno de MIDISend foi checado.
- Janela: **18:29:09–18:29:55 -03** (21:29:09–21:29:55 UTC). Uma identidade, espera de 80 ms após resposta, leitura inicial e comparação durante aproximadamente 45 s, cerca de uma consulta por segundo, uma requisição por vez. Usuário confirmou as pressões de A/B/C e repetição de A; número/momento exato dos acionamentos não foi observado independentemente.
- Identidade retornada e validada antes de continuar: **SINCO-CubeBaby**. Metadata não foi interpretada como firmware.
- **45 transmissões verificadas:** 1 identidade e 44 leituras do banco (1 inicial + 43 comparações).
- **45 respostas decodificadas:** 1 identidade e 44 respostas memória 5/endereço 0/comprimento 48. **0 timeouts, 0 escritas de memória, 0 mudanças nos dados.**
- Todas as 44 leituras retornaram o mesmo SHA-256: `be39ecafbfa56dc2e3bd66bab74e0c6009dc53ec47288f60b1ec5acb2821da2c`.
- Auditoria offline posterior revalidou todos os TX contra os dois encoders permitidos e todos os RX contra o decoder do perfil; não houve consulta a outro endereço, ajuste de parâmetro, erase, save ou firmware.
- Logs originais: [TX/RX e amostras](captures/cubebaby-2026-12-01-read-bank.jsonl), [resumo auditado](captures/cubebaby-2026-12-01-read-bank-summary.json).

### Conclusão limitada

A unidade responde a consultas de edição documentadas, o que confirma comunicação de ida/volta e fornece um controle positivo para a recepção CoreMIDI no diagnóstico ativo. Isso não transforma as capturas passivas anteriores em prova de silêncio universal.

O banco armazenado não apresentou diferença durante o ensaio. **Não é uma leitura do preset ativo nem um contador de presses.** Esse polling específico não fornece um sinal para navegação; não foi integrado ao PedalPDF. Não se demonstrou que toda consulta de estado possível seja incapaz de funcionar: faltam protocolo/captura reproduzível de estado ativo ou emissão espontânea e identificação de modo/firmware. Pressões repetidas que não alterem estado também exigem evidência própria.


## Repetição após alternar live/preset — 01/12/2026

O usuário informou “acionei o modo live/preset”. Repetida a captura bruta passiva, incluindo SysEx, na mesma fonte `SmartlinkTechnology / USB2.0 Device`, com abertura bem-sucedida (status 0), sem criar saída MIDI ou emitir consultas.

Janela: **18:32:10–18:32:55 -03** (21:32:10–21:32:55 UTC), 45 s. Solicitado A/B/C três vezes cada com intervalos, mantendo o modo; usuário confirmou “ja”. O usuário confirmou posteriormente que o modo ativo era **live**. Contagem e horário exatos dos presses não foram observados independentemente.

Resultado: **0 pacotes / 0 bytes / sem truncamento**. [Log original](captures/cubebaby-2026-12-01-after-mode-switch.jsonl). Alternar o modo não produziu eventos recebidos nessa janela. O resultado continua limitado à condição testada e não comprova silêncio em todos os modos/firmwares. Não foi repetido polling do banco armazenado, pois a consulta validada não informa o preset ativo e o ensaio anterior já mostrou conteúdo constante; não se presumiu um endereço alternativo.


## Blackbox — enumeração após troca de pedal — 01/12/2026

O usuário informou que trocou a Cube Baby pela Blackbox. A enumeração CoreMIDI fora do sandbox retornou **zero fontes**, em duas consultas. Portanto, nenhuma captura foi iniciada e não se atribuiu ausência de eventos aos botões: não havia entrada MIDI para ouvir.

A árvore USB `ioreg -p IOUSB` identificou **Black Box UltraRig / Jieli Technology**, VID `3654`, PID `5155` (hex). Interfaces expostas: (número/classe/subclasse/protocolo) `0/2/2/1`, `1/10/0/0`, `2/1/1/0`, `3/1/2/0`, `4/1/2/0`. Não foi encontrada interface classe 1/subclasse 3 nessa configuração; não foi instalado driver nem aberto transporte serial/BLE. `system_profiler SPUSBDataType` retornou lista vazia neste ambiente, então a presença USB foi confirmada pelo ioreg, não pelo relatório vazio.

A referência comunitária [USB MIDI & SysEx Architecture](https://github.com/jvsobrinho/mvave-blackbox-ble/blob/main/docs/usb_sysex_protocol.md), consultada nesta sessão, descreve uma interface USB MIDI class-compliant para o modelo estudado pelo autor. Isso não corresponde à enumeração observada localmente e não autoriza presumir igualdade de firmware/revisão/configuração. O mesmo documento distingue o túnel Bluetooth GATT de USB MIDI; comunicação com app por Bluetooth não deve ser tratada automaticamente como uma porta BLE MIDI do SO.

Evidência estruturada: [enumeração Blackbox](captures/blackbox-2026-12-01-enumeration.json). Próximo dado necessário: modelo/revisão/firmware e opções de transporte/MIDI oferecidas no menu do pedal. Nenhum comando Cube Baby foi reaproveitado; **zero mensagens enviadas à Blackbox**. O leitor PDF continua utilizável sem MIDI.


## Blackbox — reteste após atualização UltraRig — 01/12/2026

O usuário informou atualização com o novo UltraRig. A enumeração agora retornou **uma fonte CoreMIDI**, nome/displayName `Black Box UltraRig`, fabricante `Jieli Technology`. A interface USB número **5**, classe **1**, subclasse **3**, protocolo **0**, passou a aparecer; as interfaces 0–4 mantêm os valores registrados anteriormente. Versão exata do firmware não informada.

A primeira tentativa de criar cliente no sandbox retornou `-10833`, sem iniciar escuta. A captura seguinte foi executada fora do sandbox: abertura exclusiva da fonte identificada com `MIDIPortConnectSource = 0` (sucesso). Entre **19:38:36 e 19:39:21 -03**, 45 segundos, foram recebidos **0 pacotes / 0 bytes**, sem truncamento. O usuário confirmou as pressões com “ja” durante a janela; não foram registrados a sequência exata, número de repetições ou modo dos footswitches.

Captura passiva de todos os bytes entregues por CoreMIDI, incluindo eventuais SysEx; nenhuma porta de saída ou mensagem enviada. [Log bruto](captures/blackbox-2026-12-01-ultrarig-passive-raw.jsonl).

Conclusão limitada: **a atualização expôs uma entrada MIDI utilizável pelo sistema, mas a emissão espontânea dos footswitches não foi confirmada no modo testado**. Não há evento para MIDI Learn nesta captura. Próximo passo: verificar as opções de envio MIDI/atribuição dos footswitches oferecidas no pedal ou editor e repetir a escuta após configurar um controle. Nenhuma compatibilidade física completa foi declarada; o aplicativo não foi alterado.


## Publicação do código

As capturas brutas citadas neste registro permanecem apenas no ambiente local,
fora do Git, pois podem incluir identificadores do dispositivo e presets pessoais.
Os resultados e as limitações descritos acima foram preservados; os bytes brutos
não acompanham a publicação.
