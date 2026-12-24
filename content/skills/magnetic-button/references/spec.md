# Magnetic Button: spec

If the project doesn't use React, keep the behaviour and details below and build it in the project's own stack.

Build a React component called MagneticButton: a rounded pill button that leans toward the mouse cursor on a spring.

Props: children, href (render an <a> when set, otherwise a <button type="button">), strength (default 0.3, the fraction of the cursor's offset the pill follows), field (default 16, pixels of magnetic padding around the button), className.

Behaviour:
1. Wrap the pill in a static inline-block span padded by field pixels. That span is the magnetic field, so the pull starts just before the cursor reaches the button. Listen for pointer move and pointer leave on it. field={0} keeps the button at its natural size, for tight spots like a header.
2. On pointer move, measure the wrapper (not the moving pill, to avoid feedback) and take the cursor's offset from its centre. Move the pill by offset * strength.
3. Move the label inside the pill by a further offset * strength * 0.6, so the label travels further than the pill and reads as depth.
4. On pointer leave, spring everything back to zero.
5. Only react to mouse pointers, so touch taps do not make the button jump.

Details:
- Use the motion library (motion/react): useSpring for the four values (pill x and y, label x and y) with a soft spring around stiffness 170, damping 15, mass 0.5, and motion.a / motion.button / motion.span for the elements.
- Respect prefers-reduced-motion with motion's useReducedMotion: no movement at all.
- Keep a 44px minimum height for touch targets, a subtle translucent background and border, and a hover state that brightens both.
- Split the classes in two: layout that always applies (inline-flex, centring, min height, text size, colour transition), and the look (radius, border, background, padding, text colour). className replaces the look instead of being appended, so an override never fights a built-in class.
- The label should not capture pointer events.
