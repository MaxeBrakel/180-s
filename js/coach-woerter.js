/* 180's: Dart-Sprache für den Chat mit dem Coach (js/coach-chat.js). Neue Begriffe kommen einfach als Zeile dazu.
   w: Schreibweisen, klein, ä als ae, ohne Punkte. Tippfehler findet der Chat selbst. n: so nennt ihn der Coach. was: ein kurzer Satz dazu.
   Was gezählt wird, genau eines davon:
     summe [von,bis]    Aufnahmen mit dieser Summe          finish [von,bis]  beendete Legs mit diesem Rest
     feld {n,m}         Treffer auf ein Feld (m 1 bis 3)    muster 'name'     eine Rechnung in js/coach-chat.js
     keine 'Satz'       Dafür gibt es keine Daten, der Satz sagt warum
   Aufgenommen ist nur, was in mehreren Dart-Lexika gleich erklärt wird. Nicht dabei: „Feathers“ (33 oder die Flights) und andere mehrdeutige Namen. */
window.DartWoerter=[
  {w:['waschmaschine','waschmaschin','washing machine'],n:'Waschmaschine',summe:[26,26],was:'Die Waschmaschine ist eine Aufnahme mit 26 Punkten, meist 20, 5 und 1.'},
  {w:['fruehstueck','breakfast','bed and breakfast','bed n breakfast'],n:'Frühstück',summe:[26,26],was:'Frühstück heißt eine Aufnahme mit 26 Punkten, meist 20, 5 und 1. Auf Englisch „Bed and Breakfast“.'},
  {w:['bag of nuts','bag o nuts'],n:'Bag of Nuts',summe:[45,45],was:'Bag of Nuts ist ein alter englischer Name für 45 Punkte in einer Aufnahme.'},
  {w:['big fish','grosser fisch','dicker fisch','big fisch'],n:'Big Fish',finish:[170,170],was:'Der Big Fish ist das höchste Finish: 170 mit Triple 20, Triple 20 und Bull.'},
  {w:['maximum','maximale aufnahme','ton achtzig','ton eighty','one eighty','max score'],n:'Maximum',summe:[180,180],was:'Das Maximum ist die 180, also drei Pfeile in die Triple 20.'},
  {w:['ton','tonne'],n:'Ton',summe:[100,100],was:'Ein Ton sind genau 100 Punkte mit einer Aufnahme.'},
  {w:['ton vierzig','ton forty'],n:'Ton 40',summe:[140,140],was:'Ton 40 sind 140 Punkte mit einer Aufnahme.'},
  {w:['tops','double top','doppel top'],n:'Tops',feld:{n:20,m:2},was:'Tops ist die Doppel 20, ganz oben auf der Scheibe.'},
  {w:['madhouse','mad house','irrenhaus'],n:'Madhouse',feld:{n:1,m:2},was:'Madhouse ist die Doppel 1. Dort zu landen macht viele verrückt.'},
  {w:['bullseye','bulls eye','bull','bulls','rotes bull'],n:'Bullseye',feld:{n:25,m:2},was:'Das Bullseye ist die rote Mitte. Sie zählt 50.'},
  {w:['single bull','halbes bull','gruenes bull','outer bull','half bull'],n:'Single Bull',feld:{n:25,m:1},was:'Das Single Bull ist der grüne Ring um die Mitte. Er zählt 25.'},
  {w:['bull finish','bullfinish','bullseye finish'],n:'Bull-Finish',muster:'bullfinish',was:'Ein Bull-Finish endet mit dem letzten Pfeil im Bullseye.'},
  {w:['high finish','hohes finish','hohe finishes','highfinish'],n:'High Finish',finish:[100,170],was:'Ein High Finish ist ein Finish ab 100.'},
  {w:['shanghai'],n:'Shanghai',muster:'shanghai',was:'Shanghai heißt: Einfach, Doppel und Triple derselben Zahl in einer Aufnahme.'},
  {w:['three in a bed','drei im bett','3 in a bed'],n:'Three in a Bed',muster:'bed',was:'Three in a Bed heißt: alle drei Pfeile im selben Feld.'},
  {w:['neundarter','nine darter','9 darter','ninedarter','neun darter'],n:'Neundarter',muster:'neun',was:'Ein Neundarter ist das perfekte Leg: 501 Punkte mit neun Pfeilen.'},
  {w:['champagne breakfast','champagner fruehstueck'],n:'Champagne Breakfast',muster:'champagner',was:'Champagne Breakfast heißt: Triple 20, Triple 5 und Triple 1 in einer Aufnahme.'},
  {w:['bust','ueberworfen','ueberwerfen','ueberwerfe'],n:'Überworfen',muster:'bust',was:'Überworfen, auf Englisch „Bust“, heißt: mehr Punkte geworfen als übrig waren. Dann zählt die Aufnahme null.'},
  {w:['bogey zahl','bogey','bogeyzahl','bogey number','bogey zahlen','bogeys'],n:'Bogey-Zahl',muster:'bogey',was:'Bogey-Zahlen kann man mit drei Pfeilen nicht beenden: 169, 168, 166, 165, 163, 162 und 159.'},
  {w:['bouncer','abpraller','bounce out','abgeprallt'],n:'Bouncer',keine:'Abpraller merkt sich die App nicht. Sie sieht nur Pfeile, die stecken.',was:'Ein Bouncer ist ein Pfeil, der abprallt und nicht stecken bleibt. Er zählt null.'},
  {w:['robin hood','robinhood'],n:'Robin Hood',keine:'Das merkt sich die App nicht.',was:'Ein Robin Hood steckt hinten in einem anderen Pfeil statt in der Scheibe.'}
];
/* Wörter, die der Chat kennt, ohne dass sie etwas bedeuten. Steht in einer Frage etwas anderes, fragt er lieber nach */
window.DartFuellwoerter=`aber ab alle allem allen aller alles als also am an auch auf aus bei beim bin bis bisher bitte da dabei damit dann das dass dein deine dem den denn der des die dies diese diesem diesen dieser dir doch du durch eher eigentlich ein eine einem einen einer eines einfach einmal er es etwa euch fuer ganz gar gebe gegeben geht gehen gemacht genau gern gerne gib gibt gibts gleich gut gute guten hab habe haben hallo hat hatte hatten hattest hi hey hier ich ihr im immer in insgesamt ins irgendwann ist ja jede jedem jeden jemals jetzt kam kamen kann kannst kennst koennen koenntest kommt kriege leider los machen mach mache mal man mehr mein meine meinem meinen meiner meines meistens mich mir mit moechte moin muss na naechstes nach ne nem nen ner nicht nie nochmal noch nun nur ob oder oefter oft okay ok pro sag sage sagen schaffe schaffte geschafft schon schoen sehr sein seine sein seit servus sich sie sind so sollte soll sonst steht stehen stand tag tue um und uns vom von vor waere war waren warum was weil weisst welche welcher welches welchen wem wen wenn wer werde werden wert wie wieso viel viele wieviel wieviele wieoft wieder will wir wird wo wohl wollen woran worauf wuerde wurde zeig zeige zu zum zur zusammen eben mittlerweile momentan gerade aktuell aktuelle aktueller hoechst weit weiter lange richtig echt tatsaechlich ueberhaupt ungefaehr circa vielleicht zwischendurch danke super toll cool nee nein doch hinnerk jette coach trainer frage fragen antwort antworte wissen sowas jeweils einzeln einzelne beides beide habn hast letztlich eigene eigenen eigener anzahl zahl zahlen wert werte statistik daten`.split(/\s+/);
