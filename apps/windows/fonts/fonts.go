// Package fonts embeds the shared faces, all derived from the Mac app's own files (scripts/gen_fonts.py): Allo at the
// Mac's weight for the headings and the numeral (D-125), and the paper's own writing face, Write It Down Draft with
// Write It Down Draft CJK for its Chinese (D-132).
package fonts

import (
	"embed"

	"github.com/egoist/mygo/ui"
)

//go:embed *.ttf
var files embed.FS

// Draft is the Latin writing face; its metrics build the writing line box.
const Draft = "Write It Down Draft"

// Stack is the writing font list: the draft face first, its Chinese face for the characters it lacks.
const Stack = Draft + ", Write It Down Draft CJK"

// DisplayStack is the heading face: Allo at 540 (kept heading, stopped headline, rules).
const DisplayStack = "Allo Display"

// Numeral is the warning numeral's face: Allo at 360, upright.
const Numeral = "Allo Numeral"

// Register adds every shipped face, one family per role because mygo picks a face by family.
func Register() error {
	for file, family := range map[string]string{
		"Allo-Display.ttf": DisplayStack,
		"Allo-Numeral.ttf": Numeral,
		"Draft.ttf":        Draft,
		"DraftCJK.ttf":     "Write It Down Draft CJK",
	} {
		data, err := files.ReadFile(file)
		if err != nil {
			return err
		}
		if err := ui.RegisterFont(data, family); err != nil {
			return err
		}
	}
	return nil
}

// Data returns a shipped font file's bytes.
func Data(name string) []byte {
	b, _ := files.ReadFile(name)
	return b
}
