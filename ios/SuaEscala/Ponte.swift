import UIKit
import UserNotifications
import WebKit

// Recebe os pedidos de public/ios.js. Só responde à página principal do nosso endereço.
final class Ponte: NSObject, WKScriptMessageHandlerWithReply {
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        guard m.frameInfo.isMainFrame, Endereco.eNosso(m.frameInfo.request.url), let d = m.body as? [String: Any], let acao = d["acao"] as? String else { return (nil, "Pedido recusado.") }
        switch acao {
        case "produtos": return (await Loja.unica.produtos(d["ids"] as? [String] ?? []), nil)
        case "comprar":
            do { return (try await Loja.unica.compra(d["id"] as? String ?? ""), nil) } catch { return (nil, "Não consegui concluir a compra. Tente de novo.") }
        case "pendentes": return (await Loja.unica.pendentes(), nil)
        case "concluir": await Loja.unica.conclui(d["transacao"] as? String ?? ""); return (true, nil)
        case "imprimir": await Navegador.atual?.imprime(deitada: d["deitada"] as? Bool ?? false, titulo: d["titulo"] as? String ?? ""); return (true, nil)
        case "guardarEscala": return EscalaGuardada.guarda(d["json"] as? String ?? "") ? (true, nil) : (nil, "Escala em formato inesperado.")
        case "barra": Navegador.atual?.topoClaro = d["claro"] as? Bool ?? false; return (true, nil)
        case "estadoAvisos": return (await Avisos.unico.estado(), nil)
        case "ativarAvisos":
            let c = await Avisos.unico.ativa()
            return (["ok": c.ok, "codigo": c.codigo ?? ""], nil)
        case "trava":
            if let liga = d["ligar"] as? Bool { _ = await Trava.muda(liga) }
            return (["nome": Trava.nome ?? "", "ligada": Trava.ligada], nil)
        case "esquecer": EscalaGuardada.apaga(); Trava.ligada = false; return (true, nil)
        default: return (nil, "Pedido desconhecido.")
        }
    }
}

// Avisos (push): o código do aparelho vai para o servidor, que manda pela Apple.
@MainActor
final class Avisos {
    static let unico = Avisos()
    var codigoNovo: String?
    private var esperando: [CheckedContinuation<String?, Never>] = []

    func estado() async -> String {
        switch await UNUserNotificationCenter.current().notificationSettings().authorizationStatus {
        case .notDetermined: return "perguntar"
        case .denied: return "negado"
        default: return "ligado"
        }
    }
    func ativa() async -> (ok: Bool, codigo: String?) {
        let ok = (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) ?? false
        guard ok else { return (false, nil) }
        let codigo = await withCheckedContinuation { (k: CheckedContinuation<String?, Never>) in
            esperando.append(k)
            UIApplication.shared.registerForRemoteNotifications()
            Task { try? await Task.sleep(nanoseconds: 10_000_000_000); self.entrega(nil) }
        }
        return (true, codigo)
    }
    // ao abrir: se já autorizou, a Apple devolve o código de novo (ele pode mudar)
    nonisolated func renova() {
        Task { @MainActor in if await estado() == "ligado" { UIApplication.shared.registerForRemoteNotifications() } }
    }
    func chegou(_ codigo: String?) {
        if esperando.isEmpty, let codigo { codigoNovo = codigo; if let n = Navegador.atual { n.avisaPagina("ios-avisos", codigo) } } else { entrega(codigo) }
    }
    private func entrega(_ c: String?) { let l = esperando; esperando = []; l.forEach { $0.resume(returning: c) } }
}
