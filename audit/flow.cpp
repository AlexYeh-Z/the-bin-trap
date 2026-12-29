// Independent SI calculation. Conserve the amount of air expressed as a
// volume at room pressure, and find the new absolute state by bisection.
// No linked JS and no polynomial pressure update from the main solver.
#include <algorithm>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <string>

constexpr double P=101325., rho=1.204, g=9.80665;
constexpr int steps=1024;
constexpr double pi=3.14159265358979323846;

int main() {
    int id, count;
    std::string bin, arm;
    double fraction,start,fade,success,life,spread,open,extra,fric,minor;
    double shell,load,leak,k,pocket,drag,grip,gap,speed,w,h;
    int gather,blocked;
    std::cout << std::setprecision(14);
    while (std::cin >> bin >> id >> arm >> fraction >> start >> fade >> success >> life >> spread
           >> open >> extra >> fric >> minor >> shell >> load >> leak >> k >> pocket >> drag
           >> grip >> gap >> speed >> gather >> count >> w >> h >> blocked) {
        bool small=bin=="round";
        double A=(small?pi*.11*.11:.320*.235)*fraction;
        double L=small?.09:.14, ductLength=small?.248:.448, V0=pocket*1e-6;
        double T=2*L/(speed*.001), dt=T/steps, width=grip*(gather?spread:1);
        double drag0=drag*(1+extra*count*(w+4)*(h+4)/(small?450.:830.));
        double duct=0.;
        if (count && !blocked) {
            double diameter=.002*w*h/(w+h);
            duct=open*count*w*h*1e-6/std::sqrt(minor+fric*ductLength/diameter);
        }
        for (int mode=0;mode<4;++mode) {
            double roomVolume=V0, peak=0., reaction=0., peakP=0.;
            for (int j=0;j<=steps;++j) {
                double t=j*dt, theta=2*pi*t/T;
                double x=L*(t/T-std::sin(theta)/(2*pi));
                double volume=V0+A*x, a=2*pi*L*std::sin(theta)/(T*T);
                double e=leak*1e-6;
                if (gather) e+=gap*success*1e-6*std::exp(-(mode==3?t/1.5:x/L)/life);
                double lo=0.,hi=P;
                // Modes 0,1,2,3 are rigid, compliant, exponent, and timed gap.
                auto amount=[&](double d){
                    double inward=mode==1?.75*V0*d/(200.+d):0.;
                    return (volume-inward)*(1-d/P);
                };
                for(int n=0;n<52 && j;n++){
                    double d=(lo+hi)*.5;
                    double q=k*1e-6*d+duct*std::sqrt(2*d/rho);
                    q+=mode==2?e*std::sqrt(200/rho)*std::pow(d/100.,.65):e*std::sqrt(2*d/rho);
                    if (amount(d)>roomVolume+dt*q) lo=d;
                    else hi=d;
                }
                double diff=j?(hi+lo)*.5:0.;
                roomVolume=amount(diff);
                double resist=drag0*(1-fade*x/L)*(1+(start-1)*std::exp(-x/.006))+A*diff;
                peak=std::max(peak,load*g+load*a+resist);
                peakP=std::max(peakP,diff);
                reaction=std::max(reaction,resist);
            }
            std::cout<<bin<<" "<<id<<" "<<arm<<" "<<mode<<" "<<peak<<" "<<(reaction>=shell*g)
                     <<" "<<peak/width<<" "<<peakP<<"\n";
        }
    }
    return std::cin.eof()?0:2;
}
