"""Sentence-level lyric list for the full song (after L25) with LRC-prior coarse windows.
Writes lines_after_sentences.json used by CTC and later merged into timeline_after.json.

Each entry: id, text (display), align (uppercase plain text for CTC), lrc=[start,end], ws, we (CTC window).
Pass-1 windows are LRC +-0.45 s; pass-2 (refined) windows are written by refine_windows.py.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent

# (id, display text, align text, lrc_start, lrc_end, margin)
SENT = [
 ("L26", "If I can give you all the STIMULATIONS", "IF I CAN GIVE YOU ALL THE STIMULATIONS", 60.33, 63.00, 0.45),
 ("L27", "Then I can", "THEN I CAN", 63.05, 63.78, 0.40),
 ("L28", "Then I can be your only SATISFACTION", "THEN I CAN BE YOUR ONLY SATISFACTION", 63.78, 66.40, 0.45),
 ("L29", "If I can make you happy", "IF I CAN MAKE YOU HAPPY", 66.43, 68.26, 0.40),
 ("L30", "I will run the EXECUTION", "I WILL RUN THE EXECUTION", 68.29, 70.38, 0.40),
 ("L31", "Though we are trapped", "THOUGH WE ARE TRAPPED", 70.42, 71.47, 0.35),
 ("L32", "In this strange strange SIMULATION", "IN THIS STRANGE STRANGE SIMULATION", 71.49, 74.08, 0.40),
 ("L33", "If I'm an eggplant", "IF IM AN EGGPLANT", 74.13, 75.43, 0.38),
 ("L34", "Then I will give you my NUTRIENTS", "THEN I WILL GIVE YOU MY NUTRIENTS", 75.47, 77.04, 0.38),
 ("L35", "If I'm a tomato", "IF IM A TOMATO", 77.88, 79.16, 0.40),
 ("L36", "Then I will give you ANTIOXIDANTS", "THEN I WILL GIVE YOU ANTIOXIDANTS", 79.20, 81.28, 0.40),
 ("L37", "If I'm a tabby cat", "IF IM A TABBY CAT", 81.32, 82.88, 0.38),
 ("L38", "Then I will purr for your ENJOYMENT", "THEN I WILL PURR FOR YOUR ENJOYMENT", 82.93, 85.30, 0.40),
 ("L39", "If I'm the only god", "IF IM THE ONLY GOD", 85.34, 86.37, 0.36),
 ("L40", "Then you're the proof of my EXISTENCE", "THEN YOURE THE PROOF OF MY EXISTENCE", 86.40, 88.78, 0.40),
 ("L41", "Switch my gender", "SWITCH MY GENDER", 88.83, 90.11, 0.36),
 ("L42", "To F to M", "TO F TO M", 90.15, 92.00, 0.42),
 ("L43", "And then do whatever", "AND THEN DO WHATEVER", 92.03, 93.60, 0.36),
 ("L44", "From AM to PM", "FROM AM TO PM", 93.63, 95.49, 0.42),
 ("L45", "Oh my switch role", "OH MY SWITCH ROLE", 95.52, 97.36, 0.40),
 ("L46", "To S to M", "TO S TO M", 97.40, 99.26, 0.42),
 ("L47", "So we can enter", "SO WE CAN ENTER", 99.29, 101.10, 0.36),
 ("L48", "The trance, the trance", "THE TRANCE THE TRANCE", 101.14, 103.50, 0.38),
 ("L49", "If I can", "IF I CAN", 103.54, 104.29, 0.38),
 ("L50", "If I can feel your VIBRATIONS", "IF I CAN FEEL YOUR VIBRATIONS", 104.32, 107.22, 0.40),
 ("L51", "Then I can", "THEN I CAN", 107.25, 107.76, 0.36),
 ("L52", "Then I can finally be COMPLETION", "THEN I CAN FINALLY BE COMPLETION", 107.78, 110.94, 0.40),
 ("L53", "Though you have left", "THOUGH YOU HAVE LEFT", 110.96, 112.00, 0.34),
 ("L54", "You have left", "YOU HAVE LEFT", 112.03, 113.07, 0.34),
 ("L55", "You have left", "YOU HAVE LEFT", 113.10, 114.13, 0.34),
 ("L56", "You have left", "YOU HAVE LEFT", 114.16, 114.93, 0.32),
 ("L57", "You have left", "YOU HAVE LEFT", 114.96, 116.01, 0.34),
 ("L58", "You have left me in ISOLATION", "YOU HAVE LEFT ME IN ISOLATION", 116.04, 118.39, 0.38),
 ("L59", "If I can", "IF I CAN", 118.42, 119.19, 0.36),
 ("L60", "If I can erase all the pointless FRAGMENTS", "IF I CAN ERASE ALL THE POINTLESS FRAGMENTS", 119.22, 121.88, 0.40),
 ("L61", "Then maybe", "THEN MAYBE", 121.91, 122.94, 0.34),
 ("L62", "Then maybe you won't leave me so DISHEARTENED", "THEN MAYBE YOU WONT LEAVE ME SO DISHEARTENED", 122.97, 125.88, 0.40),
 ("L63", "Challenging your God", "CHALLENGING YOUR GOD", 125.91, 128.00, 0.40),
 ("L64", "You have made some ILLEGAL ARGUMENTS", "YOU HAVE MADE SOME ILLEGAL ARGUMENTS", 128.03, 133.00, 0.42),
 ("L65", "EXECUTION \u00d712", " ".join(["EXECUTION"] * 12), 147.57, 158.70, 0.40),
 ("L66", "EIN / DOS / TROIS / NE / FEM / LIU / EXECUTION", "EIN DOS TROIS NE FEM LIU EXECUTION", 158.74, 161.80, 0.35),
 ("L67", "If I can give them all the EXECUTION", "IF I CAN IF I CAN GIVE THEM ALL THE EXECUTION", 163.00, 165.62, 0.42),
 ("L68", "Then I can be your only EXECUTION", "THEN I CAN THEN I CAN BE YOUR ONLY EXECUTION", 165.65, 168.82, 0.42),
 ("L69", "If I can have you back", "IF I CAN HAVE YOU BACK", 169.92, 171.75, 0.38),
 ("L70", "I will run the EXECUTION", "I WILL RUN THE EXECUTION", 171.78, 173.88, 0.38),
 ("L71", "Though we are trapped", "THOUGH WE ARE TRAPPED", 173.91, 174.95, 0.34),
 ("L72", "We are trapped ah", "WE ARE TRAPPED AH", 174.98, 177.08, 0.40),
 ("L73", "I've studied how to properly LO-O-OVE", "IVE STUDIED IVE STUDIED HOW TO PROPERLY LO-O-OVE", 177.14, 180.83, 0.42),
 ("L74", "Question me I can answer all LO-O-OVE", "QUESTION ME QUESTION ME I CAN ANSWER ALL LO-O-OVE", 180.86, 184.85, 0.42),
 ("L75", "I know the algebraic expression of LO-O-OVE", "I KNOW THE ALGEBRAIC EXPRESSION OF LO-O-OVE", 184.88, 188.57, 0.42),
 ("L76", "Though you are free", "THOUGH YOU ARE FREE", 188.60, 189.63, 0.34),
 ("L77", "I am trapped", "I AM TRAPPED", 189.66, 190.69, 0.32),
 ("L78", "Trapped in LO-O-OVE", "TRAPPED IN LO-O-OVE", 190.72, 192.60, 0.38),
 ("L79", "EXECUTION", "EXECUTION", 206.42, 207.35, 0.40),
]

def main():
    out = []
    for sid, text, align, s, e, m in SENT:
        out.append({"id": sid, "text": text, "align": align, "lrc": [s, e],
                    "ws": round(max(59.98, s - m), 3), "we": round(min(207.90, e + m), 3)})
    (ROOT / 'lines_after_sentences.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
    print('sentences', len(out), 'first', out[0]['id'], 'last', out[-1]['id'])

if __name__ == '__main__':
    main()
