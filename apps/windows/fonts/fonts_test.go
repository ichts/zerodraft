package fonts

import (
	"testing"

	"golang.org/x/image/font/sfnt"
)

// Each face is its own family inside the file, not only in Register's map: DirectWrite matches a face by the font's
// own name table, so files that all said "Allo Variable" would collapse into one family (D-125, D-132).
func TestEveryAlloRoleNamesItsOwnFamily(t *testing.T) {
	var buf sfnt.Buffer
	for file, want := range map[string]string{"Allo-Display.ttf": DisplayStack, "Allo-Numeral.ttf": Numeral, "Draft.ttf": Draft, "DraftCJK.ttf": "Write It Down Draft CJK"} {
		f, err := sfnt.Parse(Data(file))
		if err != nil {
			t.Fatalf("%s: %v", file, err)
		}
		got, err := f.Name(&buf, sfnt.NameIDFamily)
		if err != nil || got != want {
			t.Fatalf("%s names its family %q, want %q (%v)", file, got, want, err)
		}
	}
}
