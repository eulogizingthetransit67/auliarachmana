import { r, Q, N, T, vary, en, round } from './_helpers.mjs';
import { more, lessons } from './_sat-math-more.mjs';
import { graphs } from './_sat-math-graphs.mjs';
const M = n => `$${n}$`, sg = n => n < 0 ? `- ${en(-n)}` : `+ ${en(n)}`;

const S = { id: 'satm', name: 'SAT Math', lang: 'en', note: 'Digital SAT, four Math domains', topics: [

{ id: 'algebra', name: 'Algebra', lessons: [
{ id: 'lineq', name: 'Linear equations in one variable', skills: {
  solve: ['solving linear equations', 'Clear brackets and fractions first, then move every variable term to one side. Check by substituting your answer back in.'],
  count: ['deciding how many solutions an equation has', 'Simplify both sides to ax + b. Different a: one solution. Same a, different b: none. Both the same: infinitely many.'],
  model: ['turning a word problem into an equation', 'Name the unknown, find the fixed part and the per-unit part, and write "fixed + rate × quantity = total".'] },
 q: [
  ...vary([[3,2,5,7],[4,3,2,10],[5,1,3,9]], (a,b,c,x) => { const d=a*(x-b)+c; return N('solve', r`If $${a}(x - ${b}) + ${c} = ${d}$, what is the value of $x$?`, x, r`Subtract ${c}: $${a}(x-${b}) = ${d-c}$. Divide by ${a}: $x - ${b} = ${x-b}$, so $x = ${x}$.`); }),
  Q('solve', r`If $\dfrac{2x+1}{3} = \dfrac{x+5}{2}$, what is the value of $4x$?`, ['52', ['13','That is x. The question asks for 4x.'], '26', '48', '17'].slice(0,4), r`Cross-multiply: $4x + 2 = 3x + 15$, so $x = 13$ and $4x = 52$.`, { v: 52, d: 2 }),
  Q('count', r`The equation $5(2x - 3) = 10x + k$ has infinitely many solutions. What is the value of $k$?`, [M('-15'), [M('15'),'Distribute the 5 to −3: the sign stays negative.'], [M('-3'),'Multiply −3 by 5 as well.'], M('0')], r`The left side is $10x - 15$. The two sides are identical only when $k = -15$.`, { v: -15 }),
  Q('count', r`In the equation $ax + 7 = 4x - 2$, $a$ is a constant. If the equation has no solution, what is the value of $a$?`, [M('4'), M('-4'), M('0'), M(r`\tfrac{7}{2}`)], r`No solution means equal $x$-coefficients with different constants. $7 \ne -2$, so $a = 4$.`, { d: 2, v: 4 }),
  Q('model', 'A gym charges a joining fee of \\$45 and \\$28 per month. Sara has paid \\$269 in total. For how many months has she been a member?', ['8', ['9.6','Subtract the joining fee before dividing by 28.'], '10', '6'], r`$45 + 28m = 269$, so $28m = 224$ and $m = 8$.`, { v: 224/28 }),
 ]},
{ id: 'linfn', name: 'Linear functions and inequalities', skills: {
  slope: ['finding slope and the equation of a line', 'Slope = change in y ÷ change in x. Then substitute one point to find b. Perpendicular slopes multiply to −1.'],
  interpret: ['interpreting slope and intercept in context', 'The slope carries "per" units; the intercept is the starting value when x = 0.'],
  ineq: ['writing and solving linear inequalities', '"At least" is ≥ and "at most" is ≤. Flip the sign only when you multiply or divide by a negative.'] },
 q: [
  ...vary([[2,5,6,13],[-1,7,3,-1],[1,4,5,-4]], (x1,y1,x2,y2) => { const m=(y2-y1)/(x2-x1), b=y1-m*x1; const L=(m,b)=>M(`y = ${m}x ${b<0?'- '+(-b):'+ '+b}`); return Q('slope', r`Line $\ell$ passes through $(${x1}, ${y1})$ and $(${x2}, ${y2})$ in the $xy$-plane. Which equation defines line $\ell$?`, [L(m,b), [L(m,y1),'The slope is right, but b is the value of y when x = 0, not the y of the first point.'], [L(-m,y1+m*x1),'Keep the same order of subtraction for y and x when finding the slope.'], L(m,b-m*2)], r`Slope $= \dfrac{${y2} - ${y1<0?`(${y1})`:y1}}{${x2} - ${x1<0?`(${x1})`:x1}} = ${m}$. Using $(${x1}, ${y1})$: $b = ${y1} - (${m})(${x1}) = ${b}$.`); }),
  Q('slope', r`Line $p$ is defined by $3x + 4y = 12$. Line $q$ is perpendicular to line $p$. What is the slope of line $q$?`, [M(r`\tfrac{4}{3}`), [M(r`-\tfrac{3}{4}`),'This is the slope of line p itself.'], [M(r`-\tfrac{4}{3}`),'Take the negative reciprocal: both flip and change the sign.'], M(r`\tfrac{3}{4}`)], r`$y = -\frac34 x + 3$, so the slope of $p$ is $-\frac34$. The perpendicular slope is $\frac43$.`, { d: 2 }),
  Q('interpret', r`The function $h(t) = 24 - 1.5t$ gives the height, in centimeters, of a candle $t$ hours after it is lit. What is the best interpretation of 1.5 in this context?`, ['The candle gets 1.5 centimeters shorter each hour.', ['The candle was 1.5 centimeters tall when it was lit.','The starting height is the constant term, 24.'], 'The candle burns out after 1.5 hours.', 'The candle is 1.5 centimeters tall after 24 hours.'], 'The coefficient of t is the rate of change: the height drops by 1.5 cm per hour.'),
  Q('ineq', 'A courier can carry at most 180 kilograms. Her equipment weighs 12 kilograms, and each parcel weighs 8 kilograms. Which inequality represents the number of parcels, $p$, she can carry?', [r`$12 + 8p \le 180$`, [r`$12 + 8p \ge 180$`,'"At most 180" sets an upper limit, so use ≤.'], [r`$20p \le 180$`,'The equipment is carried once, not once per parcel.'], r`$8 + 12p \le 180$`], 'Equipment (12) plus 8 kg per parcel must not exceed 180.'),
  N('ineq', r`What is the least integer value of $x$ that satisfies $-3x + 5 < -10$?`, 6, r`Subtract 5: $-3x < -15$. Dividing by $-3$ flips the sign: $x > 5$. The least integer is 6.`, { d: 2 }),
 ]},
{ id: 'system', name: 'Systems of linear equations', skills: {
  solve: ['solving a system by elimination or substitution', 'Line up like terms and look for a quick add or subtract. Before solving fully, check whether the question only wants x + y.'],
  count: ['finding the number of solutions of a system', 'Compare ratios of coefficients. Same slope with different intercepts means parallel lines and no solution.'],
  model: ['building a system from a context', 'Write one equation for the count of items and one for the total value.'] },
 q: [
  ...vary([[2,3,4,1],[3,2,5,4],[1,4,6,2]], (a,b,x,y) => N('solve', r`$${a===1?'':a}x + ${b}y = ${a*x+b*y}$
$x - y = ${x-y}$
If $(x, y)$ is the solution to the system, what is the value of $x$?`, x, r`From the second equation $y = x - ${x-y}$. Substitute: $${a===1?'':a}x + ${b}(x - ${x-y}) = ${a*x+b*y}$, so $${a+b}x = ${a*x+b*y+b*(x-y)}$ and $x = ${x}$.`)),
  Q('solve', r`If $5x + 3y = 31$ and $3x + 5y = 25$, what is the value of $x + y$?`, ['7', ['56','That is 8x + 8y. Divide by 8.'], '3', '6'], r`Add the equations: $8x + 8y = 56$, so $x + y = 7$.`, { v: 7, d: 2 }),
  Q('count', r`$2x - 6y = 9$
$kx + 3y = 4$
For what value of $k$ does the system have no solution?`, [M('-1'), [M('1'),'The y-coefficients have opposite signs, so the x-coefficients must too.'], M('-4'), M('2')], r`Multiply the second equation by $-2$: $-2kx - 6y = -8$. The lines are parallel when $-2k = 2$, so $k = -1$; $9 \ne -8$ confirms there is no solution.`, { v: -1, d: 3 }),
  Q('model', 'A theater sold 210 tickets for \\$2,340. Adult tickets cost \\$14 and student tickets cost \\$9. How many student tickets were sold?', ['120', ['90','That is the number of adult tickets.'], '105', '150'], r`$a + s = 210$ and $14a + 9s = 2340$. Substituting $a = 210 - s$: $2940 - 5s = 2340$, so $s = 120$.`, { v: (14*210-2340)/5, d: 2 }),
 ]}
]},

{ id: 'advanced', name: 'Advanced Math', lessons: [
{ id: 'quad', name: 'Quadratic equations and functions', skills: {
  roots: ['solving quadratics', 'Set the equation to zero first. Try factoring; if it does not factor quickly, use the quadratic formula.'],
  vertex: ['finding the vertex, maximum or minimum', 'The vertex is at x = −b/(2a), halfway between the zeros. Substitute that x to get the maximum or minimum value.'],
  disc: ['using the discriminant', 'b² − 4ac > 0: two real solutions; = 0: one; < 0: none. A line touching a parabola once means the discriminant is 0.'] },
 q: [
  ...vary([[3,-8],[-2,9],[4,-7]], (p,q) => { const b=-(p+q), c=p*q, hi=Math.max(p,q), lo=Math.min(p,q); return Q('roots', r`What is the positive solution to $x^2 ${sg(b)}x ${sg(c)} = 0$?`, [M(hi), [M(-lo),'A factor (x + a) gives the solution x = −a. Check the signs.'], M(Math.abs(b)), M(Math.abs(c))], r`Factor: $(x ${sg(-hi)})(x ${sg(-lo)}) = 0$, so $x = ${hi}$ or $x = ${lo}$. The positive solution is ${hi}.`); }),
  N('vertex', r`The function $f(x) = -2x^2 + 12x - 7$ has a maximum value. What is that maximum value?`, 11, r`$x = -\frac{12}{2(-2)} = 3$. $f(3) = -18 + 36 - 7 = 11$.`, { d: 2 }),
  Q('vertex', r`A parabola has $x$-intercepts at $-3$ and $9$. What is the $x$-coordinate of its vertex?`, ['3', ['6','The midpoint is (−3 + 9) ÷ 2. The distance between the intercepts is 12.'], '−3', '12'], r`The vertex lies halfway between the zeros: $\frac{-3+9}{2} = 3$.`, { v: 3 }),
  Q('disc', r`In the $xy$-plane, the line $y = 6x + c$ intersects the parabola $y = x^2 + 2x + 9$ at exactly one point. What is the value of $c$?`, ['5', ['13','Check the sign when you move c to the other side.'], '4', '9'], r`$x^2 + 2x + 9 = 6x + c$ gives $x^2 - 4x + (9 - c) = 0$. One solution: $16 - 4(9-c) = 0$, so $9 - c = 4$ and $c = 5$.`, { v: 5, d: 3 }),
  Q('disc', r`How many distinct real solutions does $3x^2 - 5x + 4 = 0$ have?`, ['Zero', 'Exactly one', ['Exactly two','Check b² − 4ac: it is negative here.'], 'Infinitely many'], r`$b^2 - 4ac = 25 - 48 = -23 < 0$, so there are no real solutions.`, { fixed: 0 }),
 ]},
{ id: 'expo', name: 'Exponential functions and exponent rules', skills: {
  growth: ['modelling growth and decay', 'Growth of r% uses the factor 1 + r/100, decay uses 1 − r/100. The exponent counts how many periods have passed.'],
  rules: ['using exponent and radical rules', 'Multiply powers: add exponents. Power of a power: multiply. A denominator in the exponent is a root.'] },
 q: [
  ...vary([[800,5,'population of a town'],[1200,8,'value of an investment, in dollars,']], (a,p,w) => Q('growth', r`The ${w} is ${a} today and increases by ${p}% each year. Which function gives its value $t$ years from now?`, [M(r`f(t) = ${a}(1.0${p})^t`), [M(r`f(t) = ${a}(0.${100-p})^t`),`A factor below 1 models a decrease.`], [M(r`f(t) = ${a}(1.${p})^t`),`1.${p} is an increase of ${p}0%. Write ${p}% as 0.0${p}.`], [M(r`f(t) = ${a} + ${a*p/100}t`),'This is linear growth: it adds the same amount each year.']], r`An increase of ${p}% multiplies the value by $1.0${p}$ each year.`)),
  Q('growth', r`A sample of 640 milligrams loses half its mass every 6 days. How many milligrams remain after 24 days?`, ['40', ['80','24 days is 4 half-lives, not 3.'], '160', '26.7'], r`$24 \div 6 = 4$ half-lives: $640 \times \left(\frac12\right)^4 = 40$.`, { v: 640/16 }),
  Q('rules', r`Which expression is equivalent to $\left(8x^6\right)^{\frac{2}{3}}$, where $x > 0$?`, [M('4x^4'), [M(r`\tfrac{16}{3}x^4`),'Raise 8 to the power ⅔; do not multiply it by ⅔.'], M('8x^4'), M('4x^9')], r`$8^{2/3} = (\sqrt[3]{8})^2 = 4$ and $x^{6\cdot 2/3} = x^4$.`, { d: 2 }),
  N('rules', r`If $\dfrac{3^{a}}{3^{b}} = 81$, what is the value of $a - b$?`, 4, r`$3^{a-b} = 81 = 3^4$, so $a - b = 4$.`),
  Q('rules', r`If $2^{x+1} = 4^{x-2}$, what is the value of $x$?`, ['5', '3', ['−3','Rewrite 4 as 2² first: 4^(x−2) = 2^(2x−4).'], '1'], r`$2^{x+1} = 2^{2x-4}$, so $x + 1 = 2x - 4$ and $x = 5$.`, { v: 5, d: 2 }),
 ]},
{ id: 'poly', name: 'Equivalent expressions, polynomials and functions', skills: {
  equiv: ['rewriting expressions', 'Expand or factor fully, then compare term by term. Plugging in an easy number like x = 2 is a quick check.'],
  factor: ['using zeros and factors', 'If p(c) = 0 then (x − c) is a factor. The remainder on division by (x − c) is p(c).'],
  func: ['evaluating and composing functions', 'Work from the inside out and replace every x with the whole input, in brackets.'] },
 q: [
  Q('equiv', r`Which expression is equivalent to $(2x - 5)^2 - (x^2 - 3)$?`, [M('3x^2 - 20x + 28'), [M('3x^2 - 20x + 22'),'Subtracting −3 adds 3.'], [M('3x^2 + 28'),'(2x − 5)² has a middle term, −20x.'], M('4x^2 - 20x + 28')], r`$4x^2 - 20x + 25 - x^2 + 3 = 3x^2 - 20x + 28$.`),
  Q('equiv', r`Which expression is equivalent to $\dfrac{x^2 - 9}{x^2 + 5x + 6}$ for $x > 0$?`, [M(r`\dfrac{x-3}{x+2}`), M(r`\dfrac{x+3}{x+2}`), [M(r`-\dfrac{9}{5x+6}`),'You can cancel factors, not separate terms.'], M(r`\dfrac{x-3}{x+3}`)], r`$\dfrac{(x-3)(x+3)}{(x+2)(x+3)} = \dfrac{x-3}{x+2}$.`, { d: 2 }),
  Q('factor', r`The polynomial $p(x)$ satisfies $p(4) = 0$ and $p(-1) = 6$. Which statement must be true?`, [r`$x - 4$ is a factor of $p(x)$.`, [r`$x + 4$ is a factor of $p(x)$.`,'p(4) = 0 gives the factor x − 4.'], r`$x + 1$ is a factor of $p(x)$.`, r`$x - 6$ is a factor of $p(x)$.`], r`By the factor theorem, $p(4) = 0$ means $(x-4)$ divides $p(x)$.`),
  N('factor', r`What is the remainder when $2x^3 - 3x^2 + 4x - 5$ is divided by $x - 2$?`, 7, r`The remainder is $p(2) = 16 - 12 + 8 - 5 = 7$.`, { d: 2 }),
  ...vary([[3,1,2],[2,5,3]], (a,b,x) => N('func', r`If $f(x) = ${a}x - ${b}$ and $g(x) = x^2 + 1$, what is the value of $g(f(${x}))$?`, (a*x-b)**2+1, r`$f(${x}) = ${a*x-b}$, then $g(${a*x-b}) = ${(a*x-b)**2} + 1 = ${(a*x-b)**2+1}$.`)),
 ]}
]},

{ id: 'psda', name: 'Problem-Solving and Data Analysis', lessons: [
{ id: 'percent', name: 'Ratios, rates and percentages', skills: {
  ratio: ['working with ratios and unit rates', 'Write units next to every number and set up the fraction so unwanted units cancel.'],
  percent: ['solving percentage problems', 'Successive changes multiply: +20% then −20% is 1.2 × 0.8. To undo a change, divide by its factor.'] },
 q: [
  Q('percent', 'The price of a jacket is reduced by 20% to \\$68. What was the original price?', ['\\$85.00', ['\\$81.60','Adding 20% back uses the wrong base. Divide 68 by 0.80.'], '\\$88.00', '\\$54.40'], r`$0.8p = 68$, so $p = 85$.`, { v: 85 }),
  ...vary([[25,20],[40,30],[50,10]], (u,d) => { const f=(1+u/100)*(1-d/100), c=en((f-1)*100); return Q('percent', r`A quantity is increased by ${u}% and the result is then decreased by ${d}%. What is the overall percent change from the original quantity?`, [f===1||Math.abs(f-1)<1e-9?'No change':(f>1?`An increase of ${c}%`:`A decrease of ${en((1-f)*100)}%`), [`An increase of ${u-d}%`,'Percentages of different bases cannot be subtracted. Multiply the factors.'], `An increase of ${u+d}%`, `A decrease of ${d/2}%`], r`$${en(1+u/100)} \times ${en(1-d/100)} = ${en(f)}$, ${Math.abs(f-1)<1e-9?'so the quantity returns to its original value':`which is ${f>1?'an increase':'a decrease'} of ${en(Math.abs(f-1)*100)}%`}.`, { d: 2 }); }),
  N('ratio', 'A machine fills 45 bottles every 2 minutes. At this rate, how many bottles does it fill in 1.5 hours?', 2025, r`1.5 hours is 90 minutes, or 45 two-minute intervals: $45 \times 45 = 2025$.`),
  Q('ratio', 'The ratio of cats to dogs at a shelter is 3 to 5. If there are 18 more dogs than cats, how many animals are at the shelter in total?', ['72', ['45','That is the number of dogs only.'], '48', '144'], r`The difference is 2 parts = 18, so one part is 9. The total is 8 parts = 72.`, { v: 72, d: 2 }),
 ]},
{ id: 'stats', name: 'Statistics and probability', skills: {
  center: ['working with mean, median and spread', 'Turn a mean into a total: mean × count. Outliers pull the mean and range but barely move the median.'],
  prob: ['finding probability from a table', 'Read the condition ("given that…") first. It fixes which row or column total goes in the denominator.'],
  infer: ['drawing conclusions from samples and studies', 'Random selection lets you generalise to the population; random assignment lets you claim cause.'] },
 q: [
  N('center', 'The mean of 5 numbers is 18. When a sixth number is added, the mean becomes 20. What is the sixth number?', 30, r`Totals: $5 \times 18 = 90$ and $6 \times 20 = 120$. The sixth number is 30.`),
  Q('center', 'A data set of 11 house prices has its largest value, \\$900,000, replaced by \\$2,400,000. Which measure must stay the same?', ['The median', 'The mean', 'The range', 'The standard deviation'], 'The largest value stays the largest, so the middle (6th) value does not move. The mean, range and standard deviation all increase.'),
  ...vary([[18,12,14,16],[24,6,10,15]], (a,b,c,d) => Q('prob', 'The table shows the club choices of students in two grades. If a student is chosen at random from Grade 11, what is the probability that the student chose science club?', [M(r`\tfrac{${c}}{${c+d}}`), [M(r`\tfrac{${c}}{${a+b+c+d}}`),'The student is known to be in Grade 11, so divide by the Grade 11 total only.'], [M(r`\tfrac{${c}}{${a+c}}`),'That is the probability of Grade 11 given science club.'], M(r`\tfrac{${d}}{${c+d}}`)], `Grade 11 has ${c} + ${d} = ${c+d} students and ${c} of them chose science.`, { tb: { head: ['','Science','Debate','Total'], rows: [['Grade 10',a,b,a+b],['Grade 11',c,d,c+d],['Total',a+c,b+d,a+b+c+d]] } })),
  Q('infer', 'A researcher surveys 300 randomly selected students from one university and finds that 62% prefer online textbooks, with a margin of error of 4%. Which conclusion is best supported?', ['Between 58% and 66% of students at that university plausibly prefer online textbooks.', ['Between 58% and 66% of all university students in the country prefer online textbooks.','The sample came from one university, so it only represents that university.'], 'Exactly 62% of students at that university prefer online textbooks.', 'Online textbooks cause students to perform better.'], 'The result applies to the population sampled, within the margin of error.', { d: 2 }),
 ]}
]},

{ id: 'geo', name: 'Geometry and Trigonometry', lessons: [
{ id: 'area', name: 'Area, volume, angles and triangles', skills: {
  area: ['finding area and volume', 'When lengths scale by k, area scales by k² and volume by k³. Write the formula before the numbers.'],
  tri: ['using angle facts and similar triangles', 'Mark all equal angles on the figure. Match corresponding sides in the same order before writing a proportion.'] },
 q: [
  ...vary([[6,10],[4,9],[3,20]], (rad,h) => Q('area', r`A right circular cylinder has a radius of ${rad} centimeters and a height of ${h} centimeters. What is its volume, in cubic centimeters?`, [M(`${rad*rad*h}\\pi`), [M(`${rad*h}\\pi`),'Square the radius in V = πr²h.'], [M(`${2*rad*h}\\pi`),'This is the curved surface area, 2πrh.'], M(`${4*rad*rad*h}\\pi`)], r`$V = \pi r^2 h = \pi(${rad})^2(${h}) = ${rad*rad*h}\pi$.`)),
  Q('area', 'Each side of a square is increased by 30%. By what percent does the area increase?', ['69%', ['60%','Multiply the factor by itself: 1.3 × 1.3.'], '30%', '90%'], r`$1.3^2 = 1.69$, an increase of 69%.`, { v: 69, d: 2 }),
  Q('tri', r`In triangle $ABC$, point $D$ lies on $\overline{AB}$ and point $E$ lies on $\overline{AC}$ so that $\overline{DE}$ is parallel to $\overline{BC}$. If $AD = 4$, $DB = 6$ and $DE = 5$, what is the length of $\overline{BC}$?`, ['12.5', ['7.5','The matching side of AD is the whole side AB = 10, not DB = 6.'], '10', '15'], r`Triangles $ADE$ and $ABC$ are similar: $\frac{BC}{5} = \frac{10}{4}$, so $BC = 12.5$.`, { v: 12.5, d: 2 }),
  N('tri', r`The angles of a triangle measure $x^\circ$, $(2x + 10)^\circ$ and $(3x - 16)^\circ$. What is the value of $x$?`, 31, r`$6x - 6 = 180$, so $x = 31$.`),
 ]},
{ id: 'trig', name: 'Right triangles, trigonometry and circles', skills: {
  trig: ['using sine, cosine and tangent', 'Label opposite, adjacent and hypotenuse from the angle you are using. For complementary angles, sin A = cos B.'],
  circle: ['working with circle equations and arcs', 'Complete the square to reach (x − h)² + (y − k)² = r². Arc length is the same fraction of 2πr as the angle is of 360°.'] },
 q: [
  ...vary([[3,4,5],[5,12,13],[8,15,17]], (a,b,c) => Q('trig', r`In right triangle $ABC$, angle $C$ is the right angle, $BC = ${a}$ and $AC = ${b}$. What is the value of $\cos A$?`, [M(r`\tfrac{${b}}{${c}}`), [M(r`\tfrac{${a}}{${c}}`),'BC is opposite angle A, so this is sin A.'], [M(r`\tfrac{${a}}{${b}}`),'This is tan A.'], M(r`\tfrac{${c}}{${b}}`)], r`The hypotenuse is $\sqrt{${a}^2 + ${b}^2} = ${c}$. $\cos A = \frac{\text{adjacent}}{\text{hypotenuse}} = \frac{${b}}{${c}}$.`)),
  Q('trig', r`In a right triangle, the acute angles measure $a^\circ$ and $b^\circ$. If $\sin a^\circ = \frac{7}{25}$, what is $\cos b^\circ$?`, [M(r`\tfrac{7}{25}`), [M(r`\tfrac{24}{25}`),'That is cos a°. The angles are complementary, so cos b° equals sin a°.'], M(r`\tfrac{25}{7}`), M(r`\tfrac{7}{24}`)], r`$a + b = 90$, so $\cos b^\circ = \sin a^\circ = \frac{7}{25}$.`),
  Q('circle', r`The equation $x^2 + y^2 - 6x + 8y = 11$ defines a circle in the $xy$-plane. What is its radius?`, ['6', ['36','That is r². Take the square root.'], r`$\sqrt{11}$`, '5'], r`Complete the square: $(x-3)^2 + (y+4)^2 = 11 + 9 + 16 = 36$, so $r = 6$.`, { v: 6, d: 3 }),
  Q('circle', r`A circle has radius 9. What is the length of an arc with a central angle of $80^\circ$?`, [M(r`4\pi`), [M(r`18\pi`),'This is the full circumference. Take 80/360 of it.'], M(r`2\pi`), M(r`8\pi`)], r`$\frac{80}{360}\times 2\pi(9) = \frac29 \times 18\pi = 4\pi$.`, { d: 2 }),
 ]}
]},
]};
for (const t of S.topics) { for (const l of t.lessons) l.q.push(...(more[l.id] || [])); t.lessons.push(...(lessons[t.id] || [])); for (const l of t.lessons) l.q.push(...(graphs[l.id] || [])); }
export default S;
