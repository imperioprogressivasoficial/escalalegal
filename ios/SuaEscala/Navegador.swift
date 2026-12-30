import SafariServices
import UIKit
import WebKit

// A tela do sistema, com o que o navegador comum não faz: baixar e compartilhar, imprimir, comprar, avisar e abrir sem internet.
final class Navegador: UIViewController {
    static weak var atual: Navegador?
    static var telaAoAbrir = ""

    private(set) var web: WKWebView!
    private let abertura = UIImageView(image: UIImage(named: "Logo"))
    private var guardada: UIViewController?
    private var baixados: [ObjectIdentifier: URL] = [:]
    private var pronto = false

    var topoClaro = false { didSet { setNeedsStatusBarAppearanceUpdate() } }
    override var preferredStatusBarStyle: UIStatusBarStyle { guardada != nil ? .default : topoClaro ? .darkContent : .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        Navegador.atual = self
        view.backgroundColor = UIColor(named: "Fundo")

        let c = WKWebViewConfiguration()
        let versao = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1"
        c.applicationNameForUserAgent = "SuaEscalaiOS/\(versao)"
        c.allowsInlineMediaPlayback = true
        c.userContentController.addScriptMessageHandler(Ponte(), contentWorld: .page, name: "suaEscala")
        web = WKWebView(frame: .zero, configuration: c)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(named: "Fundo")
        web.scrollView.contentInsetAdjustmentBehavior = .never // a página já respeita o recorte da tela
        web.scrollView.keyboardDismissMode = .interactive
        web.allowsLinkPreview = false
        web.alpha = 0
        #if DEBUG
        web.isInspectable = true
        #endif

        abertura.contentMode = .scaleAspectFit
        for v in [abertura, web!] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.topAnchor), web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor), web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            abertura.centerXAnchor.constraint(equalTo: view.centerXAnchor), abertura.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            abertura.widthAnchor.constraint(equalToConstant: 128), abertura.heightAnchor.constraint(equalToConstant: 128),
        ])
        carrega()
    }

    func carrega() {
        var destino = Endereco.app
        if let t = Navegador.telaValida(Navegador.telaAoAbrir), let u = URL(string: destino.absoluteString + "#" + t) { destino = u }
        Navegador.telaAoAbrir = ""
        let pedido = URLRequest(url: destino, timeoutInterval: 20)
        #if DEBUG
        // telas para a loja: o teste entra com uma sessão pronta e abre direto na tela pedida
        let amb = ProcessInfo.processInfo.environment
        if let s = amb["SUA_ESCALA_SESSAO"], let p = s.firstIndex(of: "="),
           let ck = HTTPCookie(properties: [.name: String(s[..<p]), .value: String(s[s.index(after: p)...]), .domain: Endereco.base.host ?? "", .path: "/"]) {
            let tela = URL(string: Endereco.app.absoluteString + "#" + (amb["SUA_ESCALA_TELA"] ?? "inicio")) ?? destino
            web.configuration.websiteDataStore.httpCookieStore.setCookie(ck) { self.web.load(URLRequest(url: tela)) }
            return
        }
        #endif
        web.load(pedido)
    }

    static func telaValida(_ t: String) -> String? {
        t.range(of: "^[A-Za-z0-9/_:-]{1,80}$", options: .regularExpression) == nil ? nil : t
    }
    func abreTela(_ link: String) {
        guard let t = Navegador.telaValida(link) else { return }
        if pronto { web.evaluateJavaScript("location.hash='\(t)'") } else { Navegador.telaAoAbrir = t }
    }
    func avisaPagina(_ evento: String, _ dado: String = "") {
        guard pronto, Endereco.eNosso(web.url) else { return }
        web.callAsyncJavaScript("window.dispatchEvent(new CustomEvent(evento,{detail:dado}))", arguments: ["evento": evento, "dado": dado], in: nil, in: .page)
    }
    func abreForaOuDentro(_ url: URL) {
        if url.scheme == "https" || url.scheme == "http", url.host != "wa.me", url.host != "api.whatsapp.com" {
            present(SFSafariViewController(url: soTexto(url)), animated: true)
        } else {
            UIApplication.shared.open(url)
        }
    }

    // termos, privacidade e ajuda dentro do app: o servidor manda a versão sem medição de anúncio e sem link para a página de vendas
    private func soTexto(_ url: URL) -> URL {
        guard Endereco.eNosso(url), var c = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return url }
        c.queryItems = (c.queryItems ?? []).filter { $0.name != "app" } + [URLQueryItem(name: "app", value: "ios")]
        return c.url ?? url
    }

    // ---------- sem internet ----------
    fileprivate func semInternet() {
        guard guardada == nil else { return }
        let tela = EscalaGuardada.tela { [weak self] in self?.tentaDeNovo() }
        addChild(tela); tela.view.frame = view.bounds; tela.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(tela.view); tela.didMove(toParent: self); guardada = tela
        setNeedsStatusBarAppearanceUpdate()
    }
    private func tentaDeNovo() { carrega() }
    fileprivate func tiraGuardada() {
        guardada?.willMove(toParent: nil); guardada?.view.removeFromSuperview(); guardada?.removeFromParent(); guardada = nil
        setNeedsStatusBarAppearanceUpdate()
    }

    // ---------- impressão ----------
    func imprime(deitada: Bool, titulo: String) async {
        let info = UIPrintInfo(dictionary: nil)
        info.outputType = .general; info.jobName = titulo.isEmpty ? "Sua Escala 5x2" : titulo
        info.orientation = deitada ? .landscape : .portrait
        let c = UIPrintInteractionController.shared
        c.printInfo = info; c.printFormatter = web.viewPrintFormatter()
        await withCheckedContinuation { (k: CheckedContinuation<Void, Never>) in
            if !c.present(animated: true, completionHandler: { _, _, _ in k.resume() }) { k.resume() }
        }
    }
    fileprivate func compartilha(_ arquivo: URL) {
        let a = UIActivityViewController(activityItems: [arquivo], applicationActivities: nil)
        a.popoverPresentationController?.sourceView = view
        a.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 40, width: 1, height: 1)
        a.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: arquivo.deletingLastPathComponent()) }
        (presentedViewController ?? self).present(a, animated: true)
    }
}

extension Navegador: WKNavigationDelegate {
    func webView(_ w: WKWebView, decidePolicyFor acao: WKNavigationAction) async -> WKNavigationActionPolicy {
        if acao.shouldPerformDownload { return .download }
        guard let url = acao.request.url, acao.targetFrame?.isMainFrame != false else { return .allow }
        if ["about", "blob", "data"].contains(url.scheme ?? "") { return .allow }
        guard Endereco.eNosso(url) else { abreForaOuDentro(url); return .cancel }
        // dentro do app só as telas do sistema; páginas públicas (termos, ajuda) abrem por cima, com botão de fechar
        if url.path == "/app" || url.path.hasPrefix("/app/") || url.path.hasPrefix("/api/") { return .allow }
        if url.path.isEmpty || url.path == "/" { carrega(); return .cancel }
        if url.path == "/excluir-conta", url.query?.contains("feito=1") == true { EscalaGuardada.apaga(); carrega() }
        abreForaOuDentro(url)
        return .cancel
    }
    func webView(_ w: WKWebView, decidePolicyFor r: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        let h = r.response as? HTTPURLResponse
        if h?.value(forHTTPHeaderField: "Content-Disposition")?.lowercased().hasPrefix("attachment") == true { return .download }
        // servidor reiniciando: mostra a escala guardada em vez de um erro cru
        if r.isForMainFrame, let s = h?.statusCode, s >= 502, s <= 504 { semInternet(); return .cancel }
        return r.canShowMIMEType ? .allow : .download
    }
    func webView(_ w: WKWebView, navigationAction: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ w: WKWebView, navigationResponse: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        pronto = true; tiraGuardada()
        if let c = Avisos.unico.codigoNovo { avisaPagina("ios-avisos", c); Avisos.unico.codigoNovo = nil }
        UIView.animate(withDuration: 0.25) { self.web.alpha = 1 }
        #if DEBUG
        // conferência no simulador: aperta um botão da página sozinho
        if let js = ProcessInfo.processInfo.environment["SUA_ESCALA_JS"] {
            DispatchQueue.main.asyncAfter(deadline: .now() + 4) { self.web.evaluateJavaScript(js) { _, e in if let e { NSLog("SUAESCALA js: %@", e.localizedDescription) } } }
        }
        #endif
    }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        let erro = e as NSError
        if erro.domain == NSURLErrorDomain, erro.code != NSURLErrorCancelled { semInternet() }
    }
    // o iPhone fechou a página para liberar memória: abre de novo
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { pronto = false; w.reload() }
}

extension Navegador: WKUIDelegate {
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for acao: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard let url = acao.request.url, !url.absoluteString.isEmpty, url.scheme != "about" else { return nil }
        if Endereco.eNosso(url), url.path.hasPrefix("/api/") {
            // arquivo que precisa do login (atestado, planilha): baixa com a sessão e abre o compartilhar
            Task { await w.startDownload(using: acao.request).delegate = self }
        } else if Endereco.eNosso(url), url.path.hasPrefix("/app") {
            w.load(acao.request)
        } else { abreForaOuDentro(url) }
        return nil
    }
    func webView(_ w: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        o.host == Endereco.base.host ? .grant : .deny // o iPhone ainda pergunta uma vez
    }
    private func pergunta(_ texto: String, campo: String? = nil, cancela: Bool, _ fim: @escaping (Bool, String?) -> Void) {
        let a = UIAlertController(title: nil, message: texto, preferredStyle: .alert)
        if let campo { a.addTextField { $0.text = campo } }
        if cancela { a.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in fim(false, nil) }) }
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in fim(true, a.textFields?.first?.text) })
        (presentedViewController ?? self).present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler fim: @escaping () -> Void) { pergunta(m, cancela: false) { _, _ in fim() } }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler fim: @escaping (Bool) -> Void) { pergunta(m, cancela: true) { ok, _ in fim(ok) } }
    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt m: String, defaultText t: String?, initiatedByFrame f: WKFrameInfo, completionHandler fim: @escaping (String?) -> Void) { pergunta(m, campo: t ?? "", cancela: true) { ok, v in fim(ok ? v : nil) } }
}

extension Navegador: WKDownloadDelegate {
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename nome: String) async -> URL? {
        let pasta = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: pasta, withIntermediateDirectories: true)
        let limpo = nome.replacingOccurrences(of: "/", with: "-")
        let u = pasta.appendingPathComponent(limpo.isEmpty ? "escala" : limpo)
        baixados[ObjectIdentifier(d)] = u
        return u
    }
    func downloadDidFinish(_ d: WKDownload) { if let u = baixados.removeValue(forKey: ObjectIdentifier(d)) { compartilha(u) } }
    func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) {
        baixados.removeValue(forKey: ObjectIdentifier(d))
        pergunta("Não consegui baixar o arquivo. Tente de novo.", cancela: false) { _, _ in }
    }
}
