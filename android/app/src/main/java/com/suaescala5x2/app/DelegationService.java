package com.suaescala5x2.app;

import com.google.androidbrowserhelper.playbilling.digitalgoods.DigitalGoodsRequestHandler;

// Liga o pagamento do Google Play (Digital Goods API) ao site aberto no app: a página chama
// getDigitalGoodsService e o Google cobra. Só vale para o navegador de confiança do aparelho (Chrome da Play).
public class DelegationService extends com.google.androidbrowserhelper.trusted.DelegationService {
    @Override
    public void onCreate() {
        super.onCreate();
        registerExtraCommandHandler(new DigitalGoodsRequestHandler(getApplicationContext()));
    }
}
