# 04 - Formulario e fluxo de leads

## Situacao encontrada no site antigo

Os formularios publicos enviam JSON para um webhook de LeadConnector/HighLevel controlado fora deste projeto. O codigo nao envia diretamente para WhatsApp ou e-mail.

O destino posterior do webhook nao pode ser determinado sem acesso a conta antiga. Ele pode ter criado um contato no CRM e disparado e-mail, SMS ou WhatsApp.

O formulario antigo tambem exibe sucesso sem verificar corretamente se o webhook aceitou o envio. Esse comportamento nao sera reproduzido.

## Campos da nova versao

| Campo | Obrigatorio | Observacao |
| --- | --- | --- |
| Nome completo | Sim | Texto com limite de tamanho |
| Telefone | Sim | Normalizar numero dos EUA |
| E-mail | Sim | Validacao de formato |
| Endereco ou cidade | Sim | Coletar apenas o necessario para o orcamento |
| Tipo de servico | Sim | Lista dos servicos confirmados |
| Data preferencial | Nao | Disponibilidade sera confirmada pela empresa |
| Metragem aproximada | Nao | Numero positivo |
| Observacoes | Nao | Texto com limite de tamanho |
| Consentimento | Sim | Aviso curto sobre contato e privacidade |

## Decisao confirmada

Ronald confirmou que os pedidos eram recebidos por e-mail e que nao havia historico de leads disponivel. A nova versao usara e-mail como canal principal. Nenhum CRM sera necessario no lancamento inicial.

## Fluxo recomendado

1. Visitante preenche o formulario.
2. Navegador valida os campos basicos.
3. Servidor valida novamente, aplica antispam e limite de envios.
4. Servidor envia o orcamento por um provedor de e-mail configurado em conta controlada pelo proprietario.
5. Depois da confirmacao do e-mail, o servidor envia os mesmos dados ao WhatsApp administrativo quando a integracao da Meta estiver configurada.
6. Durante homologacao, notificacoes e CTAs de telefone usam `+1 (863) 317-0165`.
7. Site mostra sucesso quando o e-mail e aceito. Uma falha isolada do WhatsApp e registrada no servidor sem pedir que o visitante envie um lead duplicado.
8. Em caso de falha do e-mail, o site informa o erro e oferece telefone como alternativa.

## WhatsApp

A versao de homologacao oferece uma opcao sem API: depois que o e-mail e aceito, o visitante pode abrir o WhatsApp com uma copia dos dados ja preenchida. O envio depende de o visitante tocar no botao e confirmar a mensagem. O destinatario usa o numero de teste durante a homologacao.

A notificacao automatica usa a WhatsApp Business Platform (Cloud API) no servidor. Os dados pessoais nao sao colocados em uma URL nem expostos no navegador.

O envio depende de uma conta da Meta, um numero remetente habilitado, token de acesso, numero administrativo destinatario e um modelo de mensagem aprovado. O modelo `new_quote_request` deve usar nove parametros posicionais, nesta ordem: nome, telefone, e-mail, endereco, servico, data preferencial, metragem, observacoes e ID da solicitacao.

Se a notificacao do WhatsApp falhar depois que o e-mail ja foi entregue, o visitante continua recebendo sucesso. O erro fica registrado no log da hospedagem para evitar que um novo envio gere leads duplicados.

## Ambientes

| Ambiente | Telefone | Destino do formulario |
| --- | --- | --- |
| Desenvolvimento | `+1 (863) 317-0165` | SMTP de teste ou caixa definida pelo responsavel pelo projeto |
| Homologacao | `+1 (863) 317-0165` | Caixa definida pelo responsavel pelo projeto |
| Producao | `+1 (407) 867-8938` | `cleanhivecompany@gmail.com` ou destino confirmado |

Os valores devem ficar centralizados em configuracao para que a troca final nao dependa de procurar numeros em varias paginas.
