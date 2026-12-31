import LocalAuthentication
import UIKit

// Trava com Face ID, Touch ID ou a senha do iPhone. Desligada até a pessoa ligar em Conta.
@MainActor
final class Trava {
    static var ligada: Bool {
        get { UserDefaults.standard.bool(forKey: "trava") }
        set { UserDefaults.standard.set(newValue, forKey: "trava") }
    }
    static var nome: String? {
        let c = LAContext()
        guard c.canEvaluatePolicy(.deviceOwnerAuthentication, error: nil) else { return nil }
        _ = c.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil)
        switch c.biometryType { case .faceID: return "Face ID"; case .touchID: return "Touch ID"; default: return "a senha do iPhone" }
    }
    static func confere() async -> Bool {
        (try? await LAContext().evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "Abrir a Sua Escala 5x2")) ?? false
    }
    static func muda(_ liga: Bool) async -> Bool {
        if await confere() { ligada = liga }
        return ligada
    }

    private let capa: UIWindow
    private var saida: Date?
    private var trancada = false
    private var conferindo = false

    init(cena: UIWindowScene) {
        capa = UIWindow(windowScene: cena)
        capa.windowLevel = .alert + 1
        let v = UIViewController(); v.view.backgroundColor = UIColor(named: "Fundo")
        let logo = UIImageView(image: UIImage(named: "Logo")); logo.contentMode = .scaleAspectFit
        var b = UIButton.Configuration.filled(); b.title = "Abrir"; b.baseBackgroundColor = .white; b.baseForegroundColor = UIColor(named: "Fundo"); b.cornerStyle = .large
        b.contentInsets = .init(top: 14, leading: 36, bottom: 14, trailing: 36)
        let botao = UIButton(configuration: b, primaryAction: UIAction { [weak self] _ in self?.pede() })
        for x in [logo, botao] { x.translatesAutoresizingMaskIntoConstraints = false; v.view.addSubview(x) }
        NSLayoutConstraint.activate([
            logo.centerXAnchor.constraint(equalTo: v.view.centerXAnchor), logo.centerYAnchor.constraint(equalTo: v.view.centerYAnchor, constant: -40),
            logo.widthAnchor.constraint(equalToConstant: 128), logo.heightAnchor.constraint(equalToConstant: 128),
            botao.centerXAnchor.constraint(equalTo: v.view.centerXAnchor), botao.topAnchor.constraint(equalTo: logo.bottomAnchor, constant: 32),
        ])
        capa.rootViewController = v
    }
    func aoAbrir() { if Trava.ligada { trancada = true; capa.isHidden = false } }
    // na lista de apps abertos não aparece a escala da equipe
    func esconde() { if Trava.ligada, !conferindo { capa.isHidden = false } }
    func saiu() { saida = Date() }
    func voltou() {
        guard Trava.ligada else { capa.isHidden = true; return }
        if let s = saida, Date().timeIntervalSince(s) > 60 { trancada = true }
        saida = nil
        if trancada { pede() } else { capa.isHidden = true }
    }
    private func pede() {
        guard !conferindo else { return }
        conferindo = true
        Task { if await Trava.confere() { trancada = false; capa.isHidden = true }; conferindo = false }
    }
}
