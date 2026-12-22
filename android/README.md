# BioFIT no celular (APK + Obtainium)

O app abre `biofit-treino.vercel.app` em tela cheia pelo Chrome (Trusted Web Activity). Os dados locais são os mesmos do
site aberto no Chrome: nada se perde ao trocar o atalho pelo app.

## Instalar (uma vez)
1. Instale o Obtainium: `github.com/ImranR98/Obtainium`, aba Releases.
2. **Adicionar app** e cole `https://github.com/brunofreitasbm-web/BioFIT`.
3. Toque em **Adicionar** e depois em **Instalar**.
4. Nas configurações do Obtainium, ligue a verificação e as **atualizações em segundo plano**. No Android 12 ou mais novo, ele
   costuma atualizar sem perguntar os apps que ele mesmo instalou.

## Publicar
Todo push no `main` gera o APK e uma Release `v0.1.<número>` (`.github/workflows/android.yml`).

## Chave
`keystore/biofit.jks` é fixa e pública, como no Plad. Se trocar a chave, atualize a impressão SHA-256 em
`apps/treino/public/.well-known/assetlinks.json`; sem isso o app mostra a barra de endereço do Chrome. A troca também exige
desinstalar o app antes de instalar o novo.
