// Register lightweight Prism grammar for Haskell (not included in prism-react-renderer's default bundle).
import { Prism } from "prism-react-renderer";

let registered = false;

export function ensureExtraPrismLanguages(): void {
  if (registered) return;
  registered = true;

  if (!Prism.languages.haskell) {
    Prism.languages.haskell = {
      comment: {
        pattern: /--(?![!#$%&*+./<=>?@\\^|~:-]).*|\{-[\s\S]*?-\}/,
        greedy: true,
      },
      char: {
        pattern:
          /'(?:[^\\']|\\(?:[abfnrtv\\"'&]|\^[A-Z@[\]^_]|NUL|SOH|STX|ETX|EOT|ENQ|ACK|BEL|BS|HT|LF|VT|FF|CR|SO|SI|DLE|DC1|DC2|DC3|DC4|NAK|SYN|ETB|CAN|EM|SUB|ESC|FS|GS|RS|US|SP|DEL|\d+|o[0-7]+|x[0-9a-fA-F]+))'/,
        greedy: true,
        alias: "string",
      },
      string: {
        pattern: /"(?:\\(?:\s+|.)|[^\\"])*"/,
        greedy: true,
      },
      keyword:
        /\b(?:case|class|data|default|deriving|do|else|forall|foreign|hiding|if|import|in|infix|infixl|infixr|instance|let|module|newtype|of|qualified|then|type|where)\b/,
      builtin:
        /\b(?:Bool|Char|Double|Either|Eq|Float|Foldable|Functor|Int|Integer|IO|Maybe|Monad|Monoid|Num|Ord|Rational|Read|Semigroup|Show|String|True|False|Just|Nothing|Left|Right|mempty|mappend|mconcat|foldMap|foldl'|map|filter|id|const|div|mod|gcd|lcm)\b/,
      "class-name": /\b[A-Z][a-zA-Z0-9_']*\b/,
      number: /\b(?:0[xX][0-9a-fA-F]+|0[oO][0-7]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/,
      operator: /->|<-|=>|::|<>|\.\.|[=<>!#$%&*+./?@\\^|~:-]+/,
      punctuation: /[{}[\];(),`]/,
    };
    Prism.languages.hs = Prism.languages.haskell;
  }
}
