#!/usr/bin/perl
# Generates the app icons (pure Perl PNG writer, stored deflate blocks, 2x2 anti-aliasing).
# Usage: perl tools/mkicons.pl   (run from the app folder)
use strict; use warnings;
my @crc; for my $n (0 .. 255) { my $c = $n; for (1 .. 8) { $c = $c & 1 ? 0xEDB88320 ^ ($c >> 1) : $c >> 1; } $crc[$n] = $c; }
sub crc32 { my $c = 0xFFFFFFFF; $c = $crc[($c ^ ord $_) & 0xFF] ^ ($c >> 8) for split //, $_[0]; return $c ^ 0xFFFFFFFF; }
sub adler { my ($a, $b) = (1, 0); for (unpack 'C*', $_[0]) { $a = ($a + $_) % 65521; $b = ($b + $a) % 65521; } return ($b << 16) | $a; }
sub chunk { my ($t, $d) = @_; return pack('N', length $d) . $t . $d . pack('N', crc32($t . $d)); }
sub png {
  my ($file, $w, $h, $alpha, $px) = @_;   # $px->(x,y) returns [r,g,b,a]
  my $raw = '';
  for my $y (0 .. $h - 1) { $raw .= "\0"; for my $x (0 .. $w - 1) { my $p = $px->($x, $y); $raw .= $alpha ? pack('C4', @$p) : pack('C3', @$p[0 .. 2]); } }
  my $z = "\x78\x01"; my $pos = 0; my $len = length $raw;
  while ($pos < $len) { my $n = $len - $pos > 65535 ? 65535 : $len - $pos; my $last = $pos + $n >= $len ? 1 : 0; $z .= pack('C v v', $last, $n, $n ^ 0xFFFF) . substr($raw, $pos, $n); $pos += $n; }
  $z .= pack('N', adler($raw));
  open(my $o, '>:raw', $file) or die "$file: $!";
  print $o "\x89PNG\r\n\x1a\n", chunk('IHDR', pack('N N C C C C C', $w, $h, 8, $alpha ? 6 : 2, 0, 0, 0)), chunk('IDAT', $z), chunk('IEND', '');
  close $o; printf "%s %dx%d (%d KB)\n", $file, $w, $h, (-s $file) / 1024;
}
my @NAVY = (0, 30, 40); my @RED = (255, 0, 70); my @WHITE = (255, 255, 255);
my $PI = 4 * atan2(1, 1);
# mark at centre (cx,cy) with radius unit u: red ring (270 deg arc) + white dot
sub mark_color {
  my ($x, $y, $cx, $cy, $u) = @_;
  my ($dx, $dy) = ($x - $cx, $y - $cy); my $r = sqrt($dx * $dx + $dy * $dy) / $u;
  return \@WHITE if $r <= 0.30;
  if ($r >= 0.52 && $r <= 0.70) { my $ang = atan2($dy, $dx) * 180 / $PI; $ang += 360 if $ang < 0; return \@RED unless $ang > 290 && $ang < 350; }
  return undef;
}
sub sampler {
  my ($w, $h, $bg, $scale) = @_;   # $bg: arrayref or undef (transparent)
  my ($cx, $cy, $u) = ($w / 2, $h / 2, ($w < $h ? $w : $h) / 2 * $scale);
  return sub {
    my ($x, $y) = @_; my @acc = (0, 0, 0, 0);
    for my $s ([0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]) {
      my $c = mark_color($x + $s->[0], $y + $s->[1], $cx, $cy, $u);
      if ($c) { $acc[$_] += $c->[$_] for 0 .. 2; $acc[3] += 255; }
      elsif ($bg) { $acc[$_] += $bg->[$_] for 0 .. 2; $acc[3] += 255; }
    }
    my $a = $acc[3] / 4;
    return [map({ $a ? int($acc[$_] / ($acc[3] / 255) + 0.5) : 0 } 0 .. 2), int($a + 0.5)] if !$bg;
    return [map({ int($acc[$_] / 4 + 0.5) } 0 .. 2), 255];
  };
}
png('assets/icon.png', 1024, 1024, 0, sampler(1024, 1024, \@NAVY, 0.86));
png('assets/adaptive-icon.png', 1024, 1024, 1, sampler(1024, 1024, undef, 0.52));
png('assets/splash.png', 1024, 1024, 1, sampler(1024, 1024, undef, 0.40));
png('assets/favicon.png', 64, 64, 0, sampler(64, 64, \@NAVY, 0.86));
