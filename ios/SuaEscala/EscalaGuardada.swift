import SwiftUI

// A última escala aberta fica guardada no aparelho (protegida pela senha do iPhone) e aparece quando não há internet.
struct EscalaSalva: Codable {
    struct Semana: Codable, Identifiable { let inicio: String; let abertos: [Bool]; let pessoas: [Pessoa]; var id: String { inicio } }
    struct Pessoa: Codable { let nome: String; let horario: String; let dias: [String] }
    let unidade: String; let guardada_em: String; let semanas: [Semana]
}

enum EscalaGuardada {
    private static var arquivo: URL? {
        guard let p = try? FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true) else { return nil }
        var u = p.appendingPathComponent("escala.json")
        var r = URLResourceValues(); r.isExcludedFromBackup = true; try? u.setResourceValues(r)
        return u
    }
    static func guarda(_ json: String) -> Bool {
        guard let d = json.data(using: .utf8), d.count < 2_000_000, (try? JSONDecoder().decode(EscalaSalva.self, from: d)) != nil, let a = arquivo else { return false }
        return (try? d.write(to: a, options: [.atomic, .completeFileProtection])) != nil
    }
    static func le() -> EscalaSalva? {
        guard let a = arquivo, let d = try? Data(contentsOf: a) else { return nil }
        return try? JSONDecoder().decode(EscalaSalva.self, from: d)
    }
    static func apaga() { if let a = arquivo { try? FileManager.default.removeItem(at: a) } }
    @MainActor static func tela(_ tentar: @escaping () -> Void) -> UIViewController { UIHostingController(rootView: TelaSemInternet(escala: le(), tentar: tentar)) }
}

struct TelaSemInternet: View {
    let escala: EscalaSalva?
    let tentar: () -> Void
    @State private var dia = 0
    @State private var semana = 0

    private static let iso: DateFormatter = { let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"; return f }()
    private static let curto: DateFormatter = { let f = DateFormatter(); f.locale = Locale(identifier: "pt_BR"); f.dateFormat = "EEE d/M"; return f }()

    private func data(_ s: EscalaSalva.Semana, _ d: Int) -> Date? { Self.iso.date(from: s.inicio).flatMap { Calendar.current.date(byAdding: .day, value: d, to: $0) } }

    var body: some View {
        NavigationStack {
            Group {
                if let e = escala, !e.semanas.isEmpty { lista(e) } else { vazio }
            }
            .navigationTitle(escala?.unidade ?? "Sem internet")
            .navigationBarTitleDisplayMode(.inline)
            .safeAreaInset(edge: .bottom) {
                Button(action: tentar) { Text("Tentar de novo").font(.headline).frame(maxWidth: .infinity).padding(.vertical, 8) }
                    .buttonStyle(.borderedProminent).tint(Color(red: 0.075, green: 0.318, blue: 0.706)).padding().background(.bar)
            }
        }
        .onAppear(perform: vaiParaHoje)
    }
    private var vazio: some View {
        VStack(spacing: 10) {
            Text("Sem internet").font(.title2.bold())
            Text("Conecte o celular e toque em tentar de novo. Depois de abrir uma escala, ela também aparece aqui sem internet.").multilineTextAlignment(.center).foregroundStyle(.secondary)
        }.padding(32).frame(maxHeight: .infinity)
    }
    private func lista(_ e: EscalaSalva) -> some View {
        let s = e.semanas[min(semana, e.semanas.count - 1)]
        return List {
            Section {
                Text("Sem internet. Esta é a última escala que você abriu.").font(.subheadline)
                Picker("Semana", selection: $semana) {
                    ForEach(Array(e.semanas.enumerated()), id: \.offset) { i, w in Text(data(w, 0).map { "Semana de " + Self.curto.string(from: $0) } ?? w.inicio).tag(i) }
                }
                Picker("Dia", selection: $dia) {
                    ForEach(0..<7, id: \.self) { d in Text(data(s, d).map { Self.curto.string(from: $0) } ?? "\(d + 1)").tag(d) }
                }
            }
            Section(dia < s.abertos.count && !s.abertos[dia] ? "Fechado neste dia" : "Equipe") {
                ForEach(Array(s.pessoas.enumerated()), id: \.offset) { _, p in
                    HStack {
                        VStack(alignment: .leading) { Text(p.nome).font(.body.weight(.semibold)); if !p.horario.isEmpty { Text(p.horario).font(.caption).foregroundStyle(.secondary) } }
                        Spacer()
                        let v = dia < p.dias.count ? p.dias[dia] : ""
                        Text(v.isEmpty ? "–" : v).font(.subheadline.weight(.medium)).foregroundStyle(v == "Folga" ? Color.green : .primary)
                    }.accessibilityElement(children: .combine)
                }
            }
        }
    }
    private func vaiParaHoje() {
        guard let e = escala else { return }
        let hoje = Calendar.current.startOfDay(for: Date())
        for (i, w) in e.semanas.enumerated() { for d in 0..<7 where data(w, d) == hoje { semana = i; dia = d } }
    }
}
