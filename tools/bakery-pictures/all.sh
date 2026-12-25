# draws the bakery pictures again (needs node with playwright-core, Chrome, python with opencv); about half an hour
C="0,2.9,5.6 0.08,1.10,0 .56 .8,.5,.3"
draw(){ # retry if the graphics driver drops out
  for k in 1 2 3; do node render.js $1 $2 $3 $4 $5 $6 $C2; [ $(stat -c %s $2) -gt $7 ] && return; done; }
for i in $(seq 0 16); do t=$(python -c "print('%.2f'%(.35+$i*.05))"); f=$(printf turn-%02d.png $i); rm -f $f; draw cake $f 820 820 80 $t 500000; done
[ -s pastry.png ] || { C2="0,3.4,4.9 0,.2,0 .54 .8,.5,.3"; draw pastry pastry.png 1440 960 260 0 900000; }
python post.py cake turn pastry
