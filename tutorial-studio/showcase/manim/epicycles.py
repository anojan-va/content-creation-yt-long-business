from manim import *
import numpy as np

def heart(t):
    x = 16*np.sin(t)**3
    y = 13*np.cos(t)-5*np.cos(2*t)-2*np.cos(3*t)-np.cos(4*t)
    return (x + 1j*y) / 6.0

class Epicycles(Scene):
    def construct(self):
        self.camera.background_color = "#0f1117"
        N = 41
        ts = np.linspace(0, 2*np.pi, 2048, endpoint=False)
        z = heart(ts)
        ks = sorted(range(-(N//2), N//2+1), key=lambda k: -abs(np.mean(z*np.exp(-1j*k*ts))))
        coef = [(k, np.mean(z*np.exp(-1j*k*ts))) for k in ks]
        title = Text("Fourier series: drawing with circles", font="Poppins", weight=BOLD).scale(0.6).to_edge(UP)
        sub = Text(f"{N} rotating vectors", font="Poppins").scale(0.4).set_color("#94a3b8").next_to(title, DOWN, buff=0.15)
        self.play(Write(title), FadeIn(sub, shift=UP*0.2), run_time=1.2)
        tr = ValueTracker(0)
        origin = LEFT*0.2 + DOWN*0.3
        def chain():
            g = VGroup(); p = origin
            for i, (k, c) in enumerate(coef):
                v = c*np.exp(1j*k*tr.get_value())
                q = p + np.array([v.real, v.imag, 0])
                r = abs(c)
                if r > 0.01:
                    g.add(Circle(radius=r, stroke_width=1.2, stroke_opacity=0.35, color=BLUE_B).move_to(p))
                    g.add(Line(p, q, stroke_width=2.2 if i < 6 else 1.4, color=interpolate_color(ManimColor("#7dd3fc"), ManimColor("#f0abfc"), i/len(coef))))
                p = q
            g.add(Dot(p, radius=0.05, color=YELLOW))
            return g
        arms = always_redraw(chain)
        def tip():
            p = origin.copy()
            for k, c in coef:
                v = c*np.exp(1j*k*tr.get_value()); p = p + np.array([v.real, v.imag, 0])
            return p
        path = TracedPath(tip, stroke_color="#facc15", stroke_width=5, dissipating_time=None)
        self.add(path, arms)
        self.play(tr.animate.set_value(2*np.pi), run_time=9, rate_func=linear)
        self.remove(arms)
        glow = path.copy().set_stroke(width=14, opacity=0.25)
        self.play(FadeIn(glow), path.animate.set_stroke(color="#fb7185"), run_time=1.0)
        self.wait(1.0)
