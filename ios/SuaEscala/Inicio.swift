import UIKit
import UserNotifications

// Endereço do sistema. Só em compilação de teste dá para apontar para outro servidor (ver .github/workflows/iphone.yml).
enum Endereco {
    static let base: URL = {
        #if DEBUG
        if let t = ProcessInfo.processInfo.environment["SUA_ESCALA_URL"], let u = URL(string: t) { return u }
        #endif
        return URL(string: "https://suaescala5x2.com")!
    }()
    static let app = base.appendingPathComponent("app")
    static func eNosso(_ url: URL?) -> Bool {
        guard let u = url, let h = u.host, u.scheme == base.scheme, let b = base.host else { return false }
        return h == b || h == "www." + b
    }
}

@main
final class Aplicativo: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions opcoes: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        Loja.unica.escuta()
        Avisos.unico.renova()
        return true
    }
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken codigo: Data) {
        Avisos.unico.chegou(codigo.map { String(format: "%02x", $0) }.joined())
    }
    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError erro: Error) {
        Avisos.unico.chegou(nil)
    }
    // aviso que chega com o app aberto também aparece no topo
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound] }
    // tocar no aviso abre a tela dele
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse) async {
        let link = r.notification.request.content.userInfo["link"] as? String ?? ""
        await MainActor.run { Navegador.atual?.abreTela(link); if Navegador.atual == nil { Navegador.telaAoAbrir = link } }
    }
}

final class Cena: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private var trava: Trava?
    func scene(_ scene: UIScene, willConnectTo sessao: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let cena = scene as? UIWindowScene else { return }
        let w = UIWindow(windowScene: cena)
        w.rootViewController = Navegador()
        w.makeKeyAndVisible()
        window = w
        trava = Trava(cena: cena)
        trava?.aoAbrir()
    }
    func sceneWillResignActive(_ scene: UIScene) { trava?.esconde() }
    func sceneDidEnterBackground(_ scene: UIScene) { trava?.saiu() }
    func sceneDidBecomeActive(_ scene: UIScene) { trava?.voltou() }
}
