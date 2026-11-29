#!/usr/bin/perl
# Saves the project as an Expo Snack and prints its URL.  Usage: perl tools/snack.pl SDK
use strict; use warnings;
my $sdk = shift || '58.0.0';
sub rd { local $/; open my $f, '<:raw', $_[0] or die "$_[0]"; scalar <$f> }
sub js { my $s = shift; $s =~ s/\\/\\\\/g; $s =~ s/"/\\"/g; $s =~ s/\n/\\n/g; $s =~ s/\r//g; $s =~ s/\t/\\t/g; $s =~ s/([\x00-\x1f])/sprintf('\\u%04x', ord $1)/ge; $s }
my @files = ('App.js', map { s{^\./}{}r } split /\n/, `find ./src -name '*.js' | sort`);
my $code = join ',', map { '"' . js($_) . '":{"type":"CODE","contents":"' . js(rd($_)) . '"}' } @files;
my %deps = ('expo-constants' => '~58.0.16', 'expo-device' => '~58.0.5', 'expo-notifications' => '~58.1.10', '@expo-google-fonts/cairo' => '^0.4.2', 'expo-font' => '~58.0.12', '@expo/vector-icons' => '^15.0.2', '@react-native-async-storage/async-storage' => '2.2.0', '@react-navigation/bottom-tabs' => '^7.0.0', '@react-navigation/native' => '^7.0.0',
  '@react-navigation/native-stack' => '^7.0.0', 'expo-status-bar' => '~58.0.5', 'expo-sharing' => '*', 'expo-media-library' => '*', 'react-native-view-shot' => '*', 'react-native-safe-area-context' => '~5.11.1');
my $dep1 = join ',', map { "\"$_\":\"$deps{$_}\"" } sort keys %deps;
my $dep2 = join ',', map { "\"$_\":{\"version\":\"$deps{$_}\"}" } sort keys %deps;
my $body = '{"manifest":{"sdkVersion":"' . $sdk . '","name":"Hadaf 360","description":"Hadaf 360 football app","dependencies":{' . $dep1 . '}},"code":{' . $code . '},"dependencies":{' . $dep2 . '},"isDraft":false}';
open my $o, '>:raw', 'snack-body.json' or die; print $o $body; close $o;
my $r = `curl -s -m 60 -X POST -H "Content-Type: application/json" -H "Snack-Api-Version: 3.0.0" --data-binary \@snack-body.json https://exp.host/--/api/v2/snack/save`;
unlink "snack-body.json"; print "$r\n";
