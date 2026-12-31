import StoreKit

// Compra pela App Store (StoreKit 2). O servidor confere a compra assinada pela Apple e libera o plano;
// só depois disso a página pede para concluir. Se o app fechar no meio, a compra continua pendente e é enviada ao abrir.
@MainActor
final class Loja {
    static let unica = Loja()
    private var tarefa: Task<Void, Never>?
    private var lista: [String: Product] = [:]

    nonisolated func escuta() {
        Task { @MainActor in
            guard tarefa == nil else { return }
            tarefa = Task { for await _ in Transaction.updates { Navegador.atual?.avisaPagina("ios-compra") } }
        }
    }
    func produtos(_ ids: [String]) async -> [[String: String]] {
        #if DEBUG
        // telas para a loja: o simulador não fala com a App Store, então os preços vêm do teste ("id=R$ 19,90;id=R$ 97,90")
        if let t = ProcessInfo.processInfo.environment["SUA_ESCALA_PRECOS"] {
            return t.split(separator: ";").compactMap { par in
                let c = par.split(separator: "=", maxSplits: 1).map(String.init)
                return c.count == 2 && ids.contains(c[0]) ? ["id": c[0], "preco": c[1]] : nil
            }
        }
        #endif
        guard let l = try? await Product.products(for: ids) else { return [] }
        for p in l { lista[p.id] = p }
        return l.map { ["id": $0.id, "preco": $0.displayPrice] }
    }
    func compra(_ id: String) async throws -> [String: Any] {
        if lista[id] == nil { _ = await produtos([id]) }
        guard let p = lista[id] else { throw StoreKitError.notAvailableInStorefront }
        switch try await p.purchase() {
        case .success(let v): return descreve(v)
        case .pending: return ["pendente": true]
        case .userCancelled: return ["cancelada": true]
        @unknown default: return ["cancelada": true]
        }
    }
    func pendentes() async -> [[String: Any]] {
        var l: [[String: Any]] = []
        for await v in Transaction.unfinished { l.append(descreve(v)) }
        return l
    }
    func conclui(_ transacao: String) async {
        for await v in Transaction.unfinished where String(v.unsafePayloadValue.id) == transacao { await v.unsafePayloadValue.finish() }
    }
    private func descreve(_ v: VerificationResult<Transaction>) -> [String: Any] {
        ["id": v.unsafePayloadValue.productID, "transacao": String(v.unsafePayloadValue.id), "token": v.jwsRepresentation]
    }
}
