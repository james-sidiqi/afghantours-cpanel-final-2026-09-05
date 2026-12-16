<?php
declare(strict_types=1);
/** Internal calculator. Install outside every webroot. All monetary values come from private input.
 * Amounts are integer AFN cents, except explicit fixed customer USD cents.
 * This module is never a public endpoint and does not read or write any store.
 */
function byot_internal_cost(array $plan,array $rules,array $base,array $commercial):array {
    $lines=[];$pending=[];$replaced=[];$fixed=[];$seen=[];
    $need=static function(array $row,string $key,int $min=1)use(&$pending):?int{$n=$row[$key]??null;if(!is_int($n)||$n<$min||$n>10000){$pending[]='Confirm '.$key.' for '.($row['id']??'selection');return null;}return $n;};
    $line=static function(string $id,string $label,int $q,string $unit,array $rate,bool $fixedSell=false)use(&$lines,&$pending):void{
        if(!is_int($rate['low']??null)||!is_int($rate['high']??null)||$rate['low']<0||$rate['high']<$rate['low']){$pending[]='Approved rate missing: '.$label;return;}
        $lines[]=['id'=>$id,'label'=>$label,'quantity'=>$q,'unit'=>$unit,'unit_low_afn_cents'=>$rate['low'],'unit_high_afn_cents'=>$rate['high'],'cost_low_afn_cents'=>$q*$rate['low'],'cost_high_afn_cents'=>$q*$rate['high'],'source'=>$rate['source']??'Private rate input','fixed_customer_line'=>$fixedSell];
    };
    if(($base['verified']??false)!==true)$pending[]='Base trip costs, quantities and validity require verification.';
    if(($rules['validity_confirmed']??false)!==true)$pending[]='Activity/experience rate validity needs confirmation.';
    foreach($plan['selections']??[] as $s){
        $id=(string)($s['id']??'');$rule=$rules['items'][$id]??null;
        if(!is_array($rule)){$pending[]='No approved rule for '.$id;continue;}
        $type=$rule['type']??'';
        if(isset($rule['binding_status'])&&$rule['binding_status']!=='bound')$pending[]='Active catalog mapping needs confirmation: '.$id;
        if(($s['available_confirmed']??false)!==true)$pending[]='Availability needs confirmation: '.$id;
        if($type==='included'){$line($id,'Included in normal guiding',1,'visit',['low'=>0,'high'=>0,'source'=>$rule['source']??'Owner operational rule']);continue;}
        if($type==='quote_only'){$pending[]='Private quote required: '.$id;continue;}
        if($type==='ski'){
            if(($s['province']??null)!==($rule['province']??null)||empty(($rule['province']??[]))){$pending[]='Confirm Bamyan ski location; other ski arrangements are quote-only';continue;}
            if(empty($s['ski_days'])||!is_array($s['ski_days'])){$pending[]='Confirm actual ski days and skiers: '.$id;continue;}
            $capacity=$rules['skiers_per_specialist']??null;if(!is_int($capacity)||$capacity<1){$pending[]='Confirm ski specialist capacity';continue;}
            foreach($s['ski_days'] as $day){$day['id']=$id;$n=$need($day,'skiers');$d=$need($day,'day');if($n===null||$d===null)continue;if($d>($plan['trip_days']??60)){$pending[]='Ski day is outside the trip';continue;}$key=$id.':'.$d;if(isset($seen[$key])){$pending[]='Duplicate ski-day input needs review';continue;}$seen[$key]=true;
                $line($key,'Ski equipment',$n,'skier day',($rule['equipment']??[]));$line($key,'Specialist ski guides',intdiv($n+$capacity-1,$capacity),'guide day',($rule['specialist']??[]));}
        }elseif($type==='cycling'){
            if(($s['logistics']??'')!=='local'){$pending[]='Cycling multi-day/cross-country support requires a private quote';continue;}
            $b=$need($s,'bikes');$d=$need($s,'rental_days');if($b!==null&&$d!==null)$line($id,'Bike rental',$b*$d,'bike rental day',($rule['rental']??[]));
        }elseif($type==='specialist_optional'){
            if(($s['specialist_required']??false)===true){$n=$need($s,'specialists');$d=$need($s,'specialist_days');if($n!==null&&$d!==null)$line($id,'Local specialist',$n*$d,'specialist day',($rule['specialist']??[]));}
            else $line($id,'Normal guiding; equipment/purchases separate',1,'visit',['low'=>0,'high'=>0,'source'=>$rule['source']??'Owner operational rule']);
        }elseif($type==='horse'){
            $n=$need($s,'riders');$duration=$s['duration']??'';if(!in_array($duration,['half','full'],true)){$pending[]='Confirm half/full day horse riding';continue;}if($n!==null)$line($id,'Horse and handler',$n,$duration.' day rider',($rule[$duration]??[]));
        }elseif($type==='trek'){
            $days=$s['trek_days']??null;$nights=$s['nights']??null;
            if(!is_array($days)||!$days||count($days)!==count(array_unique($days))){$pending[]='Confirm actual trekking days';continue;}
            if(!is_array($nights)){$pending[]='Confirm trekking nights';continue;}
            foreach($days as $d)if(!is_int($d)||$d<1||$d>($plan['trip_days']??60))$pending[]='Invalid trekking day';
            $line($id,'One combined local fixer/guide, additional to normal guide',count($days),'trek day',($rule['fixer']??[]));
            foreach($nights as $night){$night['id']=$id;$d=$need($night,'night');$n=$need($night,'guests');if($d===null||$n===null)continue;if($d>=($plan['trip_days']??60)){$pending[]='A trekking night cannot be on or after departure day';continue;}if(isset($replaced[$d])){$pending[]='Duplicate trekking night';continue;}$replaced[$d]=true;
                $hotels=array_filter($base['components']??[],static fn($x)=>($x['category']??'')==='hotel'&&($x['night']??null)===$d);
                if(count($hotels)!==1)$pending[]='Verify the exact hotel line to replace for trekking night '.$d;
                $line($id.':'.$d,'Tent or homestay replaces hotel',$n,'guest trekking night',($rule['lodging']??[]));}
            if(!array_key_exists('wakhan_pass_required',$s)||!is_bool($s['wakhan_pass_required']))$pending[]='Confirm whether a Wakhan pass is required';
            elseif($s['wakhan_pass_required']){
                $tourists=$s['pass_tourist_ids']??null;
                if(!is_array($tourists)||!$tourists||count($tourists)!==count(array_unique($tourists))){$pending[]='Confirm unique tourists needing Wakhan pass';continue;}
                foreach($tourists as $tourist){if(!is_string($tourist)||$tourist===''){$pending[]='Invalid Wakhan tourist reference';continue;}if(isset($fixed[$tourist]))continue;$fixed[$tourist]=$rule['pass']['fixed_sell_usd_cents']??null;$line('wakhan-pass','Wakhan pass internal cost',1,'tourist once',($rule['pass']??[]),true);}
            }
        }elseif($type==='admission'){
            $n=$need($s,'participants');$option=$s['admission']??'';if(!in_array($option,['basic','better'],true)){$pending[]='Choose basic or better admission';continue;}if($n!==null)$line($id,ucfirst($option).' experience admission (replacement, not additional)',$n,'participant',($rule[$option]??[]));
        }elseif($type==='kite'){
            $k=$need($s,'kites');$sessions=$need($s,'expert_sessions',0);if($k!==null)$line($id,'Kite and setup',$k,'kite',($rule['kite']??[]));if($sessions!==null&&$sessions>0)$line($id,'Shared expert session',$sessions,'session',($rule['expert']??[]));
        }elseif($type==='per_participant'){
            $n=$need($s,'participants');if($n!==null)$line($id,'Session/visit',$n,'participant',($rule['session']??[]));
        }elseif($type==='pottery'){
            if(($s['mode']??'visit')==='visit')$line($id,'Regular pottery visit included in guiding',1,'visit',['low'=>0,'high'=>0,'source'=>$rule['source']??'Owner rule']);
            elseif(($s['mode']??'')==='hands_on'){$n=$need($s,'sessions');if($n!==null)$line($id,'Shared potter hands-on session',$n,'session',($rule['session']??[]));}
            else $pending[]='Confirm pottery visit or hands-on session';
        }elseif($type==='shop'){
            if(($s['mode']??'visit')==='visit')$line($id,'Shop/tailor visit included; purchases separate',1,'visit',['low'=>0,'high'=>0,'source'=>$rule['source']??'Owner rule']);else $pending[]='Private weaving/tailoring demonstration requires a quote';
        }elseif($type==='culinary'){
            if(($s['mode']??'regular')!=='regular')$pending[]='Private tasting/cooking session requires a quote';
            else $line($id,'Regular visit included; meal-plan food counted once, extras self-paid',1,'visit',['low'=>0,'high'=>0,'source'=>$rule['source']??'Owner rule']);
        }else $pending[]='Unknown costing rule: '.$id;
    }
    foreach($base['components']??[] as $i=>$c){
        if(($c['category']??'')==='breakfast'&&(($c['low']??0)>0||($c['high']??0)>0))$pending[]='Breakfast is included; resolve the separate breakfast charge';
        if(($c['category']??'')==='hotel'&&is_int($c['night']??null)&&$c['night']>=($plan['trip_days']??60)){$pending[]='Departure day has no hotel night; correct the base worksheet';continue;}
        if(($c['category']??'')==='hotel'&&isset($replaced[$c['night']??'']))continue;
        if(!is_int($c['low']??null)||!is_int($c['high']??null)||$c['low']<0||$c['high']<$c['low']){$pending[]='Base component incomplete: '.($c['label']??$i);continue;}
        $line('base:'.$i,$c['label']??'Base trip service',1,'trip component',$c);
    }
    if(empty($base['components']))$pending[]='Verified base trip costs are missing';
    $low=array_sum(array_column($lines,'cost_low_afn_cents'));$high=array_sum(array_column($lines,'cost_high_afn_cents'));$fixedCostLow=0;$fixedCostHigh=0;
    foreach($lines as $l)if($l['fixed_customer_line']){$fixedCostLow+=$l['cost_low_afn_cents'];$fixedCostHigh+=$l['cost_high_afn_cents'];}
    foreach($fixed as $value)if(!is_int($value)||$value<0)$pending[]='Fixed customer pass charge missing';
    $pending=array_values(array_unique($pending));$selling=null;
    if(!is_int($commercial['fx_micros']??null)||$commercial['fx_micros']<1||($commercial['verified']??false)!==true)$pending[]='Confirm FX and commercial settings';
    if(!is_callable($commercial['calculator']??null))$pending[]='Attach the existing approved quotation calculator';
    if(!$pending){
        if(!function_exists('bcmul'))throw new RuntimeException('Private calculator requires BCMath');
        $quote=static function(int $afn)use($commercial):int{
            $usd=(int)bcdiv(bcadd(bcdiv(bcmul((string)$afn,'1000000',0),(string)$commercial['fx_micros'],8),'0.5',8),'1',0);
            $result=($commercial['calculator'])(['supplier_cost_lines'=>[['id'=>'byot-verified-nonfixed-costs','supplier_cost_cents'=>$usd]],'payment_method'=>$commercial['payment_method']??'undecided']);
            if(!is_int($result['quote_cents']??null)||$result['quote_cents']<1)throw new RuntimeException('Existing quotation calculator returned an invalid total');
            return $result['quote_cents'];
        };
        $selling=['currency'=>'USD','low_cents'=>$quote($low-$fixedCostLow)+array_sum($fixed),'high_cents'=>$quote($high-$fixedCostHigh)+array_sum($fixed),'fixed_customer_lines_usd_cents'=>array_sum($fixed)];
    }
    return ['status'=>$pending?'review':'provisional_internal_only','lines'=>$lines,'known_cost_low_afn_cents'=>$low,'known_cost_high_afn_cents'=>$high,'trip_cost_low_afn_cents'=>$pending?null:$low,'trip_cost_high_afn_cents'=>$pending?null:$high,'proposed_selling_range'=>$selling,'pending'=>array_values(array_unique($pending)),'replaced_hotel_nights'=>array_keys($replaced),'public'=>['status'=>'review','message'=>'We’ll confirm your estimate']];
}
