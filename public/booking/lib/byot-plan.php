<?php
declare(strict_types=1);
/** Public selection contract only. No prices, supplier data, new store or configuration. */
function byot_plan_validate(string $raw): array {
    if (strlen($raw)>262144) throw new InvalidArgumentException('Trip details are too long.');
    $p=json_decode($raw,true,16,JSON_THROW_ON_ERROR);
    if (!is_array($p)||($p['schema']??'')!=='byot-plan-v2') throw new InvalidArgumentException('Invalid trip format.');
    $dates=$p['preferred_dates']??'';
    if(!is_string($dates)||mb_strlen($dates)>500||preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F]/',$dates))throw new InvalidArgumentException('Check preferred dates.');
    unset($p['preferred_dates']);
    $preferred=$p['preferred_start']??'';
    if(!is_string($preferred)||($preferred!==''&&(!preg_match('/^20\d{2}-\d{2}-\d{2}$/D',$preferred)||date('Y-m-d',strtotime($preferred))!==$preferred)))throw new InvalidArgumentException('Check the preferred arrival date.');
    unset($p['preferred_start']);
    $keys=['schema','days','month','adults','children','rooms','transport','accommodation','flights','meals','provinces','attractions','activities','experiences'];
    if (array_diff(array_keys($p),$keys)||array_diff($keys,array_keys($p))) throw new InvalidArgumentException('Invalid trip fields.');
    foreach(['days'=>[1,60],'adults'=>[1,30],'children'=>[0,29]] as $k=>[$min,$max])if(!is_int($p[$k])||$p[$k]<$min||$p[$k]>$max)throw new InvalidArgumentException('Check the trip and group size.');
    if($p['adults']+$p['children']>30||($p['rooms']!==null&&(!is_int($p['rooms'])||$p['rooms']<1||$p['rooms']>$p['adults']+$p['children'])))throw new InvalidArgumentException('Check the room and group counts.');
    if(!is_string($p['month'])||($p['month']!==''&&!preg_match('/^20\d{2}-(0[1-9]|1[0-2])$/D',$p['month'])))throw new InvalidArgumentException('Check the travel month.');
    foreach(['transport'=>['budget','standard','premium','luxury'],'accommodation'=>['budget','standard','premium','luxury'],'flights'=>['yes','no'],'meals'=>['breakfast','all-inclusive']] as $k=>$allowed)if(!in_array($p[$k],$allowed,true))throw new InvalidArgumentException('Check your travel preferences.');
    $path=dirname(__DIR__,2).'/data/byot-options.json';
    if(!is_file($path)||!is_readable($path))throw new RuntimeException('Builder catalog unavailable');
    $catalog=json_decode((string)file_get_contents($path),true,32,JSON_THROW_ON_ERROR);$count=0;
    foreach(['provinces','attractions','activities','experiences'] as $k){
        if(!is_array($p[$k])||!array_is_list($p[$k])||count($p[$k])>count($catalog[$k]))throw new InvalidArgumentException('Too many highlights.');
        foreach($p[$k] as $id)if(!is_string($id)||!isset($catalog[$k][$id]))throw new InvalidArgumentException('A selected item needs to be refreshed.');
        $p[$k]=array_values(array_unique($p[$k]));sort($p[$k],SORT_STRING);if($k!=='provinces')$count+=count($p[$k]);
    }
    if($dates!=='')$p['preferred_dates']=$dates;
    if($preferred!=='')$p['preferred_start']=$preferred;
    ksort($p,SORT_STRING);return $p;
}
function byot_plan_notes(array $p,string $message):string {
    $catalog=json_decode((string)file_get_contents(dirname(__DIR__,2).'/data/byot-options.json'),true,32,JSON_THROW_ON_ERROR);
    $lines=['Build My Tour · '.$p['days'].' days','Travel month: '.($p['month']?:'Flexible'),'Travelers: '.$p['adults'].' adult(s), '.$p['children'].' child(ren)','Rooms: '.($p['rooms']??'Help me decide'),'Transport: '.$p['transport'].'; accommodation: '.$p['accommodation'],'Domestic flights: '.$p['flights'],'Breakfast included; meals: '.$p['meals'],'Estimate: staff review; no public price'];
    foreach(['provinces','attractions','activities','experiences'] as $k)$lines[]=ucfirst($k).': '.count($p[$k]).' selected; full validated wishlist retained separately.';
    $lines[]='Preferred dates: '.($p['preferred_dates']??'Flexible');
    $lines[]='Preferred arrival: '.($p['preferred_start']??'Flexible');
    $lines[]='Guest notes: '.$message;$notes=implode("\n",$lines);
    return mb_substr($notes,0,4000);
}

/** Snapshot validated labels/photos so a reopened inquiry does not lose its picks. */
function byot_selection_snapshot(array $p):array {
 $catalog=json_decode((string)file_get_contents(dirname(__DIR__,2).'/data/byot-options.json'),true,32,JSON_THROW_ON_ERROR);$out=[];
 foreach(['provinces','attractions','activities','experiences'] as $group)foreach($p[$group] as $id)$out[$group][$id]=$catalog[$group][$id];
 return $out;
}
