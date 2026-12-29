// Rendu des modèles d'e-mails avec le même moteur que Supabase (modèles Go) : cd tests/templates && go run .
package main

import (
	"bytes"
	"fmt"
	"html/template"
	"os"
	"strings"
	texttemplate "text/template"
)

func main() {
	fail := 0
	check := func(name string, ok bool, extra string) {
		mark := "✔"
		if !ok { mark = "✘"; fail++; name += "  → " + extra }
		fmt.Println("  " + mark + " " + name)
	}
	fr := []string{"Bonjour", "Ce lien est valable", "L&#39;équipe", "L'équipe", "Vous "}
	en := []string{"Hello,", "This link is valid", "The MyChainScore team"}
	has := func(s string, l []string) bool { for _, x := range l { if strings.Contains(s, x) { return true } }; return false }
	cases := []struct { name string; data map[string]interface{}; en bool }{
		{"compte anglais", map[string]interface{}{"lang": "en"}, true},
		{"compte français", map[string]interface{}{"lang": "fr"}, false},
		{"ancien compte sans langue", map[string]interface{}{"full_name": "Yayou"}, false},
		{"compte sans aucune donnée", nil, false},
		{"valeur inconnue", map[string]interface{}{"lang": "de"}, false},
		{"valeur vide", map[string]interface{}{"lang": nil}, false},
	}
	for _, f := range []struct{ file, kind, subFr, subEn string }{
		{"confirmation", "email", "Confirmez votre inscription à MyChainScore", "Confirm your MyChainScore account"},
		{"recovery", "recovery", "Réinitialisez votre mot de passe MyChainScore", "Reset your MyChainScore password"},
	} {
		body, _ := os.ReadFile("../../supabase/templates/" + f.file + ".html")
		subj, _ := os.ReadFile("../../supabase/templates/" + f.file + ".subject.txt")
		for _, c := range cases {
			vars := map[string]interface{}{"TokenHash": "abc123def456", "Data": c.data}
			var b, s bytes.Buffer
			e1 := template.Must(template.New("b").Parse(string(body))).Execute(&b, vars)
			e2 := texttemplate.Must(texttemplate.New("s").Parse(strings.TrimSpace(string(subj)))).Execute(&s, vars)
			want := f.subFr
			if c.en { want = f.subEn }
			h := b.String()
			ok := e1 == nil && e2 == nil && s.String() == want && has(h, en) == c.en && has(h, fr) != c.en &&
				strings.HasPrefix(h, "<!DOCTYPE html>") && strings.Contains(h, "/auth/confirm?token_hash=abc123def456&amp;type="+f.kind+"\"") && !strings.Contains(h, "{{") && !strings.Contains(h, "no value")
			check(f.file+", "+c.name, ok, fmt.Sprint(e1, e2, " | ", s.String()))
			if dir := os.Getenv("SHOTS"); dir != "" && c.name == "compte anglais" { os.WriteFile(dir+"/mail-"+f.file+"-en.html", b.Bytes(), 0o644) }
		}
	}
	if fail > 0 { os.Exit(1) }
}
