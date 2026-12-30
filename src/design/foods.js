// The built-in food list: name, serving, and ten nutrients. It ships with the app, so searching sends no requests
const FOODS = `Oatmeal with milk|1 bowl|230|10|36|5|190|2.2|75|330|1.9|1.2
Blueberries|1 cup|85|1|21|0.5|9|0.4|9|115|0.2|0
Banana|1 medium|105|1.3|27|0.4|6|0.3|32|420|0.2|0
Apple|1 medium|95|0.5|25|0.3|11|0.2|9|195|0.1|0
Orange|1 medium|62|1.2|15|0.2|52|0.1|13|237|0.1|0
Eggs|2 large|143|12.6|0.7|9.5|56|1.8|12|138|1.3|2
Egg white|3 whites|51|11|0.7|0.2|7|0.1|11|162|0|0
Whole wheat toast|2 slices|160|8|28|2|90|1.8|48|160|1.1|0
Peanut butter|2 tbsp|190|7|7|16|17|0.6|54|200|0.8|0
Greek yogurt|1 cup|150|20|8|4|230|0.1|22|280|1.2|0
Milk|1 glass|122|8|12|5|300|0|27|340|1|2.7
Soy milk|1 glass|105|6|12|4|300|1|37|290|0.6|2.7
Whey protein|1 scoop|120|24|3|1.5|120|0.6|30|150|1|0
Paneer|100 g|290|18|4|23|480|0.3|26|100|2.7|0
Tofu, firm|150 g|215|25|4|13|400|4|85|350|2.3|0
Curd|1 cup|150|8.5|11|8|295|0.1|29|380|1.4|0.2
Idli with sambar|3 pieces|260|9|50|2.5|60|2|50|340|1.1|0
Masala dosa|1 dosa|380|8|56|14|45|2|45|400|1.1|0
Poha|1 plate|270|6|46|7|25|3.5|35|220|0.8|0
Upma|1 bowl|250|6|38|8|25|1.8|30|170|0.7|0
Roti|2 pieces|210|7|42|2|25|2.4|60|190|1.3|0
White rice|1 cup, cooked|205|4.3|45|0.4|16|1.9|19|55|0.8|0
Brown rice|1 cup, cooked|218|4.5|46|1.6|20|1|86|154|1.2|0
Quinoa|1 cup, cooked|222|8|39|3.6|31|2.8|118|318|2|0
Dal|1 bowl|200|12|32|3|40|4|60|480|1.6|0
Rajma|1 bowl|230|13|37|4|75|4|75|640|1.6|0
Chole|1 bowl|270|13|40|7|90|4.5|75|520|2.3|0
Sambar|1 bowl|140|7|22|3|60|2.3|45|420|0.9|0
Palak paneer|1 bowl|290|15|11|21|420|3.8|95|620|2|0
Chicken curry|1 bowl|300|27|9|17|45|2|40|430|2|0.2
Chicken biryani|1 plate|520|28|62|17|60|3|60|520|2.6|0.2
Grilled chicken breast|150 g|248|46|0|5.4|23|1.5|44|384|1.5|0.2
Chicken rice bowl|1 bowl|540|42|58|14|60|3|85|720|2.6|0.2
Turkey sandwich|1 sandwich|350|24|38|11|120|3|55|430|2.3|0.1
Salmon|150 g|310|33|0|19|18|0.5|45|575|0.7|16
Tuna|1 can|130|29|0|1|15|1.6|31|270|0.9|2
Prawns|150 g|150|34|0.3|0.5|105|0.8|58|390|2.4|0
Beef, lean|150 g|330|40|0|18|20|3.9|33|500|9|0.1
Lentil soup|1 bowl|190|12|30|3|45|3.6|50|520|1.5|0
Pasta with tomato sauce|1 plate|420|14|78|6|60|3.5|70|600|1.8|0
Baked potato|1 large|278|7.5|63|0.4|45|3.2|84|1600|1.1|0
Sweet potato|1 medium|112|2|26|0.1|39|0.8|33|440|0.4|0
Spinach|1 cup, cooked|41|5.3|6.8|0.5|245|6.4|157|840|1.4|0
Broccoli|1 cup, cooked|55|3.7|11|0.6|62|1|33|457|0.7|0
Mixed salad|1 bowl|60|3|11|1|60|1.6|35|480|0.5|0
Avocado|Half|160|2|9|15|12|0.6|29|485|0.6|0
Almonds|30 g|174|6.4|6.5|15|80|1.1|81|220|0.9|0
Cashews|30 g|166|5.5|9|13|11|2|88|198|1.7|0
Pumpkin seeds|30 g|168|9|3.2|15|14|2.5|165|240|2.3|0
Mushrooms, sunlit|1 cup|25|3|4|0.3|3|0.5|10|360|0.6|10
Hummus|4 tbsp|140|4.5|9|10|28|1.5|43|140|0.8|0
Dark chocolate|30 g|170|2.2|13|12|21|3.4|65|205|0.9|0
Coffee with milk|1 cup|45|2.3|3.7|2.4|88|0|14|170|0.3|0.8`
  .split('\n')
  .map((l) => {
    const [n, s, ...v] = l.split('|')
    return { n, s, v: v.map(Number) }
  })
export { FOODS }
